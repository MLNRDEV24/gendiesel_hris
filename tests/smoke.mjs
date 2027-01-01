// End-to-end test of a running app with an EMPTY database. It leaves its test rows behind.
// SMOKE_URL, SMOKE_ADMIN_EMAIL and SMOKE_ADMIN_PASSWORD say what to test and how to sign in.
import { randomBytes } from 'node:crypto'
import { createRequire } from 'node:module'

const require = createRequire(new URL('../frontend/package.json', import.meta.url))
const { HubConnectionBuilder, LogLevel } = require('@microsoft/signalr')

const base = process.env.SMOKE_URL ?? 'http://localhost:10000'
const email = process.env.SMOKE_ADMIN_EMAIL ?? 'admin@gendiesel.local'
const password = process.env.SMOKE_ADMIN_PASSWORD
if (!password) throw new Error('Set SMOKE_ADMIN_PASSWORD.')

const call = (path, { token, body } = {}) =>
  fetch(base + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  })

const check = (name, ok) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`)
  if (!ok) process.exitCode = 1
}

check('me without token is 401', (await call('/api/auth/me')).status === 401)
check('wrong password is 401', (await call('/api/auth/login', { body: { email, password: 'nope' } })).status === 401)

const login = await call('/api/auth/login', { body: { email, password } })
check('admin login is 200', login.status === 200)
const { token } = await login.json()

const me = await (await call('/api/auth/me', { token })).json()
check('me returns Admin role', me.roles?.includes('Admin'))

const connection = new HubConnectionBuilder()
  .withUrl(base + '/hubs/notifications', { accessTokenFactory: () => token })
  .configureLogging(LogLevel.None)
  .build()
const received = new Promise((resolve) => {
  connection.on('ReceiveNotification', resolve)
  setTimeout(() => resolve(null), 10000)
})
await connection.start()
check('SignalR connects with JWT', connection.state === 'Connected')

const testUser = { email: 'smoke.test@gendiesel.local', password: `Aa1!${randomBytes(8).toString('hex')}`, firstName: 'Smoke', lastName: 'Test', role: 'Employee' }
const registered = await call('/api/auth/register', { token, body: testUser })
check('admin registers an employee (201)', registered.status === 201)
check('MediatR event reaches SignalR client', (await received) === 'Smoke Test was added as Employee.')
await connection.stop()

const employee = await (await call('/api/auth/login', { body: { email: testUser.email, password: testUser.password } })).json()
check('employee cannot register users (403)', (await call('/api/auth/register', { token: employee.token, body: testUser })).status === 403)

const guid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const send = (method, path, token, body) =>
  fetch(base + path, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body && { 'Content-Type': 'application/json' }) },
    body: body && JSON.stringify(body),
  })

check('user id is a GUID', guid.test(me.id))
check('invalid register body is 400', (await send('POST', '/api/auth/register', token, { ...testUser, email: 'bad' })).status === 400)

const names = ['Smoke A', 'Smoke B', 'Smoke C']
const made = []
for (const name of names) made.push(await send('POST', '/api/departments', token, { name, description: 'smoke' }))
check('create departments (201)', made.every((r) => r.status === 201))
const [first] = await Promise.all(made.map((r) => r.json()))
check('department has GUID and audit fields', guid.test(first.id) && first.dateCreated.endsWith('Z') && first.dateUpdated === null && first.isActive)
check('duplicate name is 409', (await send('POST', '/api/departments', token, { name: 'Smoke A' })).status === 409)
check('duplicate name in another case is 409', (await send('POST', '/api/departments', token, { name: 'SMOKE a' })).status === 409)
check('blank name is 400', (await send('POST', '/api/departments', token, { name: '  ' })).status === 400)
check('get by id is 200', (await send('GET', `/api/departments/${first.id}`, token)).status === 200)

const page2 = await (await send('GET', '/api/departments?page=2&pageSize=2', token)).json()
check('page 2 of 2 holds one item', page2.totalCount === 3 && page2.totalPages === 2 && page2.items.length === 1 && page2.items[0].name === 'Smoke C')
const clamped = await (await send('GET', '/api/departments?page=0&pageSize=9999', token)).json()
check('page and pageSize are clamped', clamped.page === 1 && clamped.pageSize === 100)

const updated = await (await send('PUT', `/api/departments/${first.id}`, token, { name: 'Smoke A2', description: null, isActive: true })).json()
check('update sets dateUpdated, keeps dateCreated', updated.name === 'Smoke A2' && updated.dateUpdated !== null && updated.dateCreated.slice(0, 23) === first.dateCreated.slice(0, 23))
check('update without isActive is 400', (await send('PUT', `/api/departments/${first.id}`, token, { name: 'x' })).status === 400)
check('delete is 204', (await send('DELETE', `/api/departments/${first.id}`, token)).status === 204)
const active = await (await send('GET', '/api/departments', token)).json()
const all = await (await send('GET', '/api/departments?includeInactive=true', token)).json()
check('deleted department is only inactive', active.totalCount === 2 && all.totalCount === 3)
check('employee can list (200)', (await send('GET', '/api/departments', employee.token)).status === 200)
check('employee cannot create (403)', (await send('POST', '/api/departments', employee.token, { name: 'Nope' })).status === 403)

const dept = await (await send('POST', '/api/departments', token, { name: 'Smoke Emp Dept' })).json()
const posResponse = await send('POST', '/api/positions', token, { name: 'Smoke Tester' })
check('create position (201)', posResponse.status === 201)
const tester = await posResponse.json()
const lead = await (await send('POST', '/api/positions', token, { name: 'Smoke Lead' })).json()
check('duplicate position is 409', (await send('POST', '/api/positions', token, { name: 'Smoke Lead' })).status === 409)
check('update position', (await (await send('PUT', `/api/positions/${lead.id}`, token, { name: 'Smoke Lead', description: 'Leads', isActive: true })).json()).description === 'Leads')
check('employee role can list positions', (await send('GET', '/api/positions', employee.token)).status === 200)
check('employee role cannot create positions (403)', (await send('POST', '/api/positions', employee.token, { name: 'Nope' })).status === 403)
const person = { employeeNumber: 'SMOKE-1', firstName: 'Smoke', lastName: 'Person', email: 'smoke.person@gendiesel.local', positionId: tester.id, hireDate: '2026-01-15', departmentId: dept.id }
const createdEmp = await send('POST', '/api/employees', token, person)
check('create employee (201)', createdEmp.status === 201)
const emp = await createdEmp.json()
check('employee has GUID, department name, audit fields', guid.test(emp.id) && emp.departmentName === 'Smoke Emp Dept' && emp.hireDate === '2026-01-15' && emp.isActive)
check('unknown position is 400', (await send('POST', '/api/employees', token, { ...person, employeeNumber: 'SMOKE-3', email: 'three@gendiesel.local', positionId: '00000000-0000-0000-0000-000000000001' })).status === 400)
check('duplicate employee is 409', (await send('POST', '/api/employees', token, person)).status === 409)
check('unknown department is 400', (await send('POST', '/api/employees', token, { ...person, employeeNumber: 'SMOKE-2', email: 'two@gendiesel.local', departmentId: '00000000-0000-0000-0000-000000000001' })).status === 400)
check('create with bad email is 400', (await send('POST', '/api/employees', token, { ...person, email: 'bad' })).status === 400)
const path = `/api/employees/${emp.id}`
check('update with bad email is 400', (await send('PUT', path, token, { ...person, email: 'bad', isActive: true })).status === 400)
check('update without hire date is 400', (await send('PUT', path, token, { ...person, hireDate: undefined, isActive: true })).status === 400)
check('update with blank name is 400', (await send('PUT', path, token, { ...person, firstName: ' ', isActive: true })).status === 400)
const promoted = await (await send('PUT', path, token, { ...person, positionId: lead.id, isActive: true })).json()
check('update employee', promoted.positionName === 'Smoke Lead' && promoted.dateUpdated !== null)
check('get employee by id', (await send('GET', path, token)).status === 200)
check('deactivate employee (204)', (await send('DELETE', path, token)).status === 204)
const activeEmps = await (await send('GET', '/api/employees', token)).json()
const allEmps = await (await send('GET', '/api/employees?includeInactive=true', token)).json()
check('deactivated employee hidden by default', !activeEmps.items.some((e) => e.id === emp.id) && allEmps.items.some((e) => e.id === emp.id))
await send('DELETE', `/api/departments/${dept.id}`, token)
check('can edit employee in a deactivated department', (await send('PUT', path, token, { ...person, isActive: true })).status === 200)
check('employee role cannot read employees (403)', (await send('GET', '/api/employees', employee.token)).status === 403)

const request = { jobTitle: 'Smoke Mechanic', description: 'smoke' }
const createdForm = await send('POST', '/api/manpower-forms', token, request)
check('create manpower form (201)', createdForm.status === 201)
const form = await createdForm.json()
check('manpower form starts Pending with GUID and audit fields', guid.test(form.id) && form.status === 'Pending' && form.isActive && form.dateCreated.endsWith('Z') && form.dateUpdated === null)
check('blank job title is 400', (await send('POST', '/api/manpower-forms', token, { jobTitle: ' ' })).status === 400)
const formPath = `/api/manpower-forms/${form.id}`
const approved = await (await send('PUT', formPath, token, { ...request, status: 'Approved', isActive: true })).json()
check('update sets status and dateUpdated', approved.status === 'Approved' && approved.dateUpdated !== null)
check('status survives a reload', (await (await send('GET', formPath, token)).json()).status === 'Approved')
check('unknown status name is 400', (await send('PUT', formPath, token, { ...request, status: 'Nope', isActive: true })).status === 400)
check('unknown status number is 400', (await send('PUT', formPath, token, { ...request, status: 99, isActive: true })).status === 400)
check('deactivate manpower form (204)', (await send('DELETE', formPath, token)).status === 204)
const activeForms = await (await send('GET', '/api/manpower-forms?pageSize=100', token)).json()
const allForms = await (await send('GET', '/api/manpower-forms?pageSize=100&includeInactive=true', token)).json()
check('deactivated form hidden by default', !activeForms.items.some((f) => f.id === form.id) && allForms.items.some((f) => f.id === form.id))
check('employee role cannot read manpower forms (403)', (await send('GET', '/api/manpower-forms', employee.token)).status === 403)

const before = await (await send('GET', '/api/dashboard', token)).json()
const dashDept = await (await send('POST', '/api/departments', token, { name: 'Smoke Dash Dept' })).json()
const today = new Date().toISOString().slice(0, 10)
await send('POST', '/api/employees', token, { employeeNumber: 'SMOKE-D', firstName: 'Dash', lastName: 'Person', email: 'smoke.dash@gendiesel.local', positionId: tester.id, hireDate: today, departmentId: dashDept.id })
await send('POST', '/api/manpower-forms', token, { jobTitle: 'Smoke Mechanic' })
const after = await (await send('GET', '/api/dashboard', token)).json()
check('dashboard counts new records', after.activeEmployees === before.activeEmployees + 1 && after.activeDepartments === before.activeDepartments + 1 && after.pendingManpowerForms === before.pendingManpowerForms + 1)
check('dashboard groups by department', after.employeesByDepartment.some((d) => d.label === 'Smoke Dash Dept' && d.count === 1))
check('dashboard lists every status', after.manpowerFormsByStatus.map((s) => s.label).join() === 'Pending,Approved,Rejected')
check('dashboard has 12 months ending with this one', after.hiresByMonth.length === 12 && after.hiresByMonth[11].count === before.hiresByMonth[11].count + 1)
check('employee role cannot read dashboard (403)', (await send('GET', '/api/dashboard', employee.token)).status === 403)

check('deactivate position (204)', (await send('DELETE', `/api/positions/${lead.id}`, token)).status === 204)
check('cannot assign a deactivated position (400)', (await send('POST', '/api/employees', token, { ...person, employeeNumber: 'SMOKE-4', email: 'four@gendiesel.local', positionId: lead.id })).status === 400)
