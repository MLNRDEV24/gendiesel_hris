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

// The token is only in the HttpOnly cookie. The tests take it from there and send it as a header.
const sessionCookie = (response) =>
  response.headers.getSetCookie().find((cookie) => cookie.startsWith('gendiesel.session=')) ?? ''
const tokenFrom = (response) => sessionCookie(response).split(';')[0].split('=')[1]
const session = async (credentials) => ({ token: tokenFrom(await call('/api/auth/login', { body: credentials })) })

const login = await call('/api/auth/login', { body: { email, password } })
check('admin login is 200', login.status === 200)
const cookie = sessionCookie(login)
check('the session cookie is HttpOnly, Secure and SameSite=Strict',
  ['; httponly', '; secure', '; samesite=strict'].every((flag) => cookie.toLowerCase().includes(flag)))
const token = tokenFrom(login)
check('the token is not in the response body', !(await login.text()).includes(token))
const withCookie = await fetch(base + '/api/auth/me', { headers: { Cookie: cookie.split(';')[0] } })
check('the cookie alone signs a request in', withCookie.status === 200)
const logout = await fetch(base + '/api/auth/logout', { method: 'POST' })
check('logout clears the cookie', logout.status === 204 && sessionCookie(logout).startsWith('gendiesel.session=;'))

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

const guid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const send = (method, path, token, body) =>
  fetch(base + path, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body && { 'Content-Type': 'application/json' }) },
    body: body && JSON.stringify(body),
  })

check('user id is a GUID', guid.test(me.id))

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

const page2 = await (await send('GET', '/api/departments?page=2&rowsPerPage=2', token)).json()
check('page 2 of 2 holds one item', page2.totalCount === 3 && page2.totalPages === 2 && page2.items.length === 1 && page2.items[0].name === 'Smoke C')
const clamped = await (await send('GET', '/api/departments?page=0&rowsPerPage=9999', token)).json()
check('page and rows per page are clamped', clamped.page === 1 && clamped.rowsPerPage === 100)

const find = async (path, search) =>
  (await (await send('GET', `${path}?search=${encodeURIComponent(search)}`, token)).json())
check('search ignores case and matches part of a name', (await find('/api/departments', 'OKE b')).items.map((d) => d.name).join() === 'Smoke B')
check('search reads the description too', (await find('/api/departments', 'smok')).totalCount === 3)
check('a wildcard in the search is plain text', (await find('/api/departments', '%')).totalCount === 0)
check('blank search returns everything', (await find('/api/departments', '  ')).totalCount === 3)

const updated = await (await send('PUT', `/api/departments/${first.id}`, token, { name: 'Smoke A2', description: null, isActive: true })).json()
check('update sets dateUpdated, keeps dateCreated', updated.name === 'Smoke A2' && updated.dateUpdated !== null && updated.dateCreated.slice(0, 23) === first.dateCreated.slice(0, 23))
check('update without isActive is 400', (await send('PUT', `/api/departments/${first.id}`, token, { name: 'x' })).status === 400)
check('delete is 204', (await send('DELETE', `/api/departments/${first.id}`, token)).status === 204)
const active = await (await send('GET', '/api/departments', token)).json()
const all = await (await send('GET', '/api/departments?includeInactive=true', token)).json()
check('deleted department is only inactive', active.totalCount === 2 && all.totalCount === 3)
// Roles
const roleList = await (await send('GET', '/api/roles', token)).json()
check('four built-in roles', roleList.totalCount === 4 && roleList.items.every((r) => r.isBuiltIn && guid.test(r.id)))
const roleId = (name) => roleList.items.find((r) => r.name === name).id
const madeRole = await send('POST', '/api/roles', token, { name: 'Smoke Auditor' })
check('create role (201)', madeRole.status === 201)
const auditor = await madeRole.json()
check('role has GUID and audit fields', guid.test(auditor.id) && auditor.isActive && !auditor.isBuiltIn && auditor.dateCreated.endsWith('Z'))
check('duplicate role in another case is 409', (await send('POST', '/api/roles', token, { name: 'SMOKE auditor' })).status === 409)
const renamed = await (await send('PUT', `/api/roles/${auditor.id}`, token, { name: 'Smoke Checker', description: 'x', isActive: true })).json()
check('update role', renamed.name === 'Smoke Checker' && renamed.dateUpdated !== null)
check('built-in role cannot be renamed (400)', (await send('PUT', `/api/roles/${roleId('HR')}`, token, { name: 'People', isActive: true })).status === 400)
check('built-in role cannot be deactivated (400)', (await send('DELETE', `/api/roles/${roleId('Admin')}`, token)).status === 400)
check('deactivate role (204)', (await send('DELETE', `/api/roles/${auditor.id}`, token)).status === 204)

// One account per employee
const accountDept = await (await send('POST', '/api/departments', token, { name: 'Smoke Account Dept' })).json()
const accountPos = await (await send('POST', '/api/positions', token, { name: 'Smoke Account Position', departmentId: accountDept.id })).json()
const hire = (employeeNumber, firstName, lastName, address) => ({ employeeNumber, firstName, lastName, email: address, phoneNumber: '0917 555 0100', hireDate: '2026-01-15', departmentId: accountDept.id, positionId: accountPos.id })
const holderInput = hire('SMOKE-A', 'Smoke', 'Test', 'smoke.test@gendiesel.local')
const holder = await (await send('POST', '/api/employees', token, holderInput)).json()
check('new employee has no account', holder.userId === null && holder.withAccount === false)
const account = `/api/employees/${holder.id}/account`
const userPassword = `Aa1!${randomBytes(8).toString('hex')}`
check('deactivated role cannot be used (400)', (await send('POST', account, token, { password: userPassword, roleId: auditor.id })).status === 400)
check('weak password is 400', (await send('POST', account, token, { password: 'abc', roleId: roleId('Employee') })).status === 400)
check('admin creates the account (201)', (await send('POST', account, token, { password: userPassword, roleId: roleId('Employee') })).status === 201)
check('MediatR event reaches SignalR client', (await received) === 'Smoke Test was added as Employee.')
await connection.stop()
check('second account for the employee is 409', (await send('POST', account, token, { password: userPassword, roleId: roleId('Employee') })).status === 409)
const holderNow = await (await send('GET', `/api/employees/${holder.id}`, token)).json()
check('employee records the account id', guid.test(holderNow.userId) && holderNow.withAccount === true)

const signIn = () => call('/api/auth/login', { body: { email: holderInput.email, password: userPassword } })
const employee = { token: tokenFrom(await signIn()) }
check('employee role cannot create accounts (403)', (await send('POST', account, employee.token, { password: userPassword, roleId: roleId('Admin') })).status === 403)
check('employee role cannot read roles (403)', (await send('GET', '/api/roles', employee.token)).status === 403)

// The same account cannot be given to a second employee.
await send('PUT', `/api/employees/${holder.id}`, token, { ...holderInput, email: 'smoke.moved@gendiesel.local', isActive: true })
const second = await (await send('POST', '/api/employees', token, hire('SMOKE-B', 'Other', 'Person', holderInput.email))).json()
check('an account belongs to one employee only (409)', (await send('POST', `/api/employees/${second.id}/account`, token, { roleId: roleId('Employee') })).status === 409)

await send('DELETE', `/api/employees/${holder.id}`, token)
check('deactivated employee cannot sign in', (await signIn()).status === 401)
check('their open session is refused', (await call('/api/auth/me', { token: employee.token })).status === 401)
await send('PUT', `/api/employees/${holder.id}`, token, { ...holderInput, email: 'smoke.moved@gendiesel.local', isActive: true })
check('restored employee can sign in', (await signIn()).status === 200)

// An account can be made while adding the employee.
const together = (employeeNumber, address, extra) => ({ ...hire(employeeNumber, 'Jo', 'Li', address), ...extra })
const hrPassword = `Aa1!${randomBytes(8).toString('hex')}`
check('one-letter first name is 400', (await send('POST', '/api/employees', token, { ...together('SMOKE-N1', 'n1@gendiesel.local'), firstName: 'J' })).status === 400)
check('padded one-letter last name is 400', (await send('POST', '/api/employees', token, { ...together('SMOKE-N2', 'n2@gendiesel.local'), lastName: ' L ' })).status === 400)
const weak = together('SMOKE-H', 'smoke.hr@gendiesel.local', { account: { password: 'abc', roleId: roleId('HR') } })
check('weak password refuses the new employee (400)', (await send('POST', '/api/employees', token, weak)).status === 400)
check('account without a role is 400', (await send('POST', '/api/employees', token, { ...weak, account: { password: hrPassword, roleId: null } })).status === 400)
const withAccount = await send('POST', '/api/employees', token, { ...weak, account: { password: hrPassword, roleId: roleId('HR') } })
check('employee and account are created together (201)', withAccount.status === 201 && guid.test((await withAccount.json()).userId))
const hr = await session({ email: weak.email, password: hrPassword })
check('the new account can sign in', typeof hr.token === 'string')
check('HR cannot hand out accounts (403)', (await send('POST', '/api/employees', hr.token, together('SMOKE-H2', 'h2@gendiesel.local', { account: { password: hrPassword, roleId: roleId('Admin') } }))).status === 403)
check('HR can still add an employee (201)', (await send('POST', '/api/employees', hr.token, together('SMOKE-H3', 'h3@gendiesel.local'))).status === 201)
check('existing account email is 409 when adding', (await send('POST', '/api/employees', token, together('SMOKE-X', email, { account: { password: hrPassword, roleId: roleId('HR') } }))).status === 409)

// An existing account with the employee's email is linked, not replaced.
const adminRecord = await (await send('POST', '/api/employees', token, hire('SMOKE-ADM', 'Dana', 'Reyes', email))).json()
const link = await send('POST', `/api/employees/${adminRecord.id}/account`, token, { password: 'Ignored-1!', roleId: roleId('Employee') })
check('existing account is linked (200)', link.status === 200 && (await link.json()).userId === me.id)
check('a linked account goes by the employee name', (await (await call('/api/auth/me', { token })).json()).firstName === 'Dana')
await send('DELETE', `/api/employees/${adminRecord.id}`, token)
check('admin keeps sign-in with a deactivated record', (await call('/api/auth/login', { body: { email, password } })).status === 200)

check('employee can list (200)', (await send('GET', '/api/departments', employee.token)).status === 200)
check('employee cannot create (403)', (await send('POST', '/api/departments', employee.token, { name: 'Nope' })).status === 403)

const dept = await (await send('POST', '/api/departments', token, { name: 'Smoke Emp Dept' })).json()
const posResponse = await send('POST', '/api/positions', token, { name: 'Smoke Tester', departmentId: dept.id })
check('create position (201)', posResponse.status === 201)
const tester = await posResponse.json()
const lead = await (await send('POST', '/api/positions', token, { name: 'Smoke Lead', departmentId: dept.id })).json()
check('position records its department', tester.departmentId === dept.id && tester.departmentName === 'Smoke Emp Dept')
check('position without a department is 400', (await send('POST', '/api/positions', token, { name: 'Smoke Loose' })).status === 400)
check('position in an unknown department is 400', (await send('POST', '/api/positions', token, { name: 'Smoke Loose', departmentId: '00000000-0000-0000-0000-000000000001' })).status === 400)
check('duplicate position is 409', (await send('POST', '/api/positions', token, { name: 'Smoke Lead', departmentId: dept.id })).status === 409)
check('update position', (await (await send('PUT', `/api/positions/${lead.id}`, token, { name: 'Smoke Lead', description: 'Leads', departmentId: dept.id, isActive: true })).json()).description === 'Leads')
check('employee role can list positions', (await send('GET', '/api/positions', employee.token)).status === 200)
check('employee role cannot create positions (403)', (await send('POST', '/api/positions', employee.token, { name: 'Nope' })).status === 403)
const person = { employeeNumber: 'SMOKE-1', firstName: 'Smoke', lastName: 'Person', email: 'smoke.person@gendiesel.local', phoneNumber: '+63 (917) 555-0101', positionId: tester.id, hireDate: '2026-01-15', departmentId: dept.id }
const createdEmp = await send('POST', '/api/employees', token, person)
check('create employee (201)', createdEmp.status === 201)
const emp = await createdEmp.json()
check('employee has GUID, department name, audit fields', guid.test(emp.id) && emp.departmentName === 'Smoke Emp Dept' && emp.hireDate === '2026-01-15' && emp.isActive)
check('unknown position is 400', (await send('POST', '/api/employees', token, { ...person, employeeNumber: 'SMOKE-3', email: 'three@gendiesel.local', positionId: '00000000-0000-0000-0000-000000000001' })).status === 400)
check('duplicate employee is 409', (await send('POST', '/api/employees', token, person)).status === 409)
const sameEmail = await send('POST', '/api/employees', token, { ...person, employeeNumber: 'SMOKE-U', email: '  SMOKE.Person@Gendiesel.local ' })
check('duplicate email in another case with spaces is 409', sameEmail.status === 409 && (await sameEmail.json()).detail === 'Another employee already uses that email.')
const sameNumber = await send('POST', '/api/employees', token, { ...person, email: 'other.mail@gendiesel.local' })
check('duplicate employee number names the number', sameNumber.status === 409 && (await sameNumber.json()).detail === 'Another employee already has that employee number.')
const otherInput = { ...person, employeeNumber: 'SMOKE-U', firstName: 'Second', lastName: 'Mail', email: 'second.mail@gendiesel.local' }
const other = await (await send('POST', '/api/employees', token, otherInput)).json()
check('update to a taken email is 409', (await send('PUT', `/api/employees/${other.id}`, token, { ...otherInput, email: person.email.toUpperCase(), isActive: true })).status === 409)
check('update keeping its own email is 200', (await send('PUT', `/api/employees/${other.id}`, token, { ...otherInput, isActive: true })).status === 200)
const twins = await Promise.all(['SMOKE-R1', 'SMOKE-R2'].map((employeeNumber) => send('POST', '/api/employees', token, { ...person, employeeNumber, email: 'race@gendiesel.local' })))
check('same email sent twice at once is added once', twins.map((r) => r.status).sort().join() === '201,409')
check('unknown department is 400', (await send('POST', '/api/employees', token, { ...person, employeeNumber: 'SMOKE-2', email: 'two@gendiesel.local', departmentId: '00000000-0000-0000-0000-000000000001' })).status === 400)
check('email under 6 characters is 400', (await send('POST', '/api/employees', token, { ...person, employeeNumber: 'SMOKE-E', email: 'a@b.c' })).status === 400)
check('phone under 7 digits is 400', (await send('POST', '/api/employees', token, { ...person, employeeNumber: 'SMOKE-P', email: 'phone@gendiesel.local', phoneNumber: '123-456' })).status === 400)
check('phone with letters is 400', (await send('POST', '/api/employees', token, { ...person, employeeNumber: 'SMOKE-P', email: 'phone@gendiesel.local', phoneNumber: '0917abc5550101' })).status === 400)
check('missing phone is 400', (await send('POST', '/api/employees', token, { ...person, employeeNumber: 'SMOKE-P', email: 'phone@gendiesel.local', phoneNumber: undefined })).status === 400)
check('create with bad email is 400', (await send('POST', '/api/employees', token, { ...person, email: 'bad' })).status === 400)
const path = `/api/employees/${emp.id}`
check('update with bad email is 400', (await send('PUT', path, token, { ...person, email: 'bad', isActive: true })).status === 400)
check('update without hire date is 400', (await send('PUT', path, token, { ...person, hireDate: undefined, isActive: true })).status === 400)
check('update with blank name is 400', (await send('PUT', path, token, { ...person, firstName: ' ', isActive: true })).status === 400)
const reportsTo = (managerId) => send('PUT', path, token, { ...person, managerId, isActive: true })
const managed = await (await reportsTo(other.id)).json()
check('employee records a manager', managed.managerId === other.id && managed.managerName === 'Second Mail')
check('nobody manages themselves (400)', (await reportsTo(emp.id)).status === 400)
check('unknown manager is 400', (await reportsTo('00000000-0000-0000-0000-000000000001')).status === 400)
check('managers cannot form a circle (400)', (await send('PUT', `/api/employees/${other.id}`, token, { ...otherInput, managerId: emp.id, isActive: true })).status === 400)
const promoted = await (await send('PUT', path, token, { ...person, positionId: lead.id, isActive: true })).json()
check('update employee', promoted.positionName === 'Smoke Lead' && promoted.dateUpdated !== null)
check('get employee by id', (await send('GET', path, token)).status === 200)
for (const [what, search] of [['phone', '555-0101'], ['number', 'smoke-1'], ['full name', 'smoke person'], ['email', 'PERSON@'], ['position', 'smoke lead'], ['department', 'emp dept']]) {
  check(`employee search by ${what}`, (await find('/api/employees', search)).items.some((e) => e.id === emp.id))
}
check('position search', (await find('/api/positions', 'LEAD')).totalCount === 1)
check('position search by department', (await find('/api/positions', 'emp dept')).totalCount === 2)
check('role search', (await find('/api/roles', 'admi')).items.map((r) => r.name).join() === 'Admin')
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
const activeForms = await (await send('GET', '/api/manpower-forms?rowsPerPage=100', token)).json()
const allForms = await (await send('GET', '/api/manpower-forms?rowsPerPage=100&includeInactive=true', token)).json()
check('manpower form search', (await (await send('GET', '/api/manpower-forms?includeInactive=true&search=MECHAN', token)).json()).totalCount === 1)
check('deactivated form hidden by default', !activeForms.items.some((f) => f.id === form.id) && allForms.items.some((f) => f.id === form.id))
check('employee role cannot read manpower forms (403)', (await send('GET', '/api/manpower-forms', employee.token)).status === 403)
check('employee role cannot submit manpower forms (403)', (await send('POST', '/api/manpower-forms', employee.token, request)).status === 403)
await send('POST', '/api/employees', token, { ...hire('SMOKE-M', 'Manny', 'Reyes', 'smoke.manager@gendiesel.local'), account: { password: hrPassword, roleId: roleId('Manager') } })
const manager = await session({ email: 'smoke.manager@gendiesel.local', password: hrPassword })
check('manager can read manpower forms', (await send('GET', '/api/manpower-forms', manager.token)).status === 200)
check('manager cannot read employees (403)', (await send('GET', '/api/employees', manager.token)).status === 403)
const listen = async (accessToken) => {
  const hub = new HubConnectionBuilder()
    .withUrl(base + '/hubs/notifications', { accessTokenFactory: () => accessToken })
    .configureLogging(LogLevel.None)
    .build()
  const messages = []
  hub.on('ReceiveNotification', (message) => messages.push(message))
  await hub.start()
  return { hub, messages }
}
const listeners = await Promise.all([token, hr.token, manager.token].map(listen))
check('manager can submit a manpower form (201)', (await send('POST', '/api/manpower-forms', manager.token, { jobTitle: 'Smoke Welder' })).status === 201)
await new Promise((resolve) => setTimeout(resolve, 1500))
const [toAdmin, toHr, toManager] = listeners.map((listener) => listener.messages.join())
check('admin and HR are notified of a new request', toAdmin === 'New manpower request: Smoke Welder.' && toHr === toAdmin)
check('the notification is for admin and HR only', toManager === '')
await Promise.all(listeners.map((listener) => listener.hub.stop()))
check('built-in Manager role cannot be deactivated (400)', (await send('DELETE', `/api/roles/${roleId('Manager')}`, token)).status === 400)

// The salary budget is for HR only
const budgeted = await (await send('POST', '/api/manpower-forms', hr.token, { jobTitle: 'Smoke Budget', annualSalaryBudget: 480000.5 })).json()
const budgetPath = `/api/manpower-forms/${budgeted.id}`
const budgetSeenBy = async (who) => (await (await send('GET', budgetPath, who)).json()).annualSalaryBudget
check('HR sets and reads the salary budget', budgeted.annualSalaryBudget === 480000.5 && (await budgetSeenBy(hr.token)) === 480000.5)
check('admin and manager do not see the budget', (await budgetSeenBy(token)) === null && (await budgetSeenBy(manager.token)) === null)
const budgetList = await (await send('GET', '/api/manpower-forms?search=Smoke%20Budget', manager.token)).json()
check('the list hides the budget too', budgetList.items.length === 1 && budgetList.items[0].annualSalaryBudget === null)
await send('PUT', budgetPath, manager.token, { jobTitle: 'Smoke Budget', status: 'Approved', isActive: true, annualSalaryBudget: 1 })
check('a manager update leaves the budget alone', (await budgetSeenBy(hr.token)) === 480000.5)
const ignored = await (await send('POST', '/api/manpower-forms', manager.token, { jobTitle: 'Smoke No Budget', annualSalaryBudget: 99 })).json()
check('a budget from a manager is ignored', (await (await send('GET', `/api/manpower-forms/${ignored.id}`, hr.token)).json()).annualSalaryBudget === null)
check('negative budget is 400', (await send('POST', '/api/manpower-forms', hr.token, { jobTitle: 'x', annualSalaryBudget: -1 })).status === 400)
const budgetLogs = (await (await send('GET', '/api/audit-logs?search=manpower-forms&rowsPerPage=100', token)).json()).items.filter((a) => a.requestBody?.includes('Smoke Budget'))
check('the audit log masks the budget', budgetLogs.length > 0 && budgetLogs.every((a) => !a.requestBody.includes('480000') && a.requestBody.includes('"***"')))

const before = await (await send('GET', '/api/dashboard', token)).json()
const dashDept = await (await send('POST', '/api/departments', token, { name: 'Smoke Dash Dept' })).json()
const today = new Date().toISOString().slice(0, 10)
await send('POST', '/api/employees', token, { employeeNumber: 'SMOKE-D', firstName: 'Dash', lastName: 'Person', email: 'smoke.dash@gendiesel.local', phoneNumber: '09175550102', positionId: tester.id, hireDate: today, departmentId: dashDept.id })
await send('POST', '/api/manpower-forms', token, { jobTitle: 'Smoke Mechanic' })
const after = await (await send('GET', '/api/dashboard', token)).json()
check('dashboard counts new records', after.activeEmployees === before.activeEmployees + 1 && after.activeDepartments === before.activeDepartments + 1 && after.pendingManpowerForms === before.pendingManpowerForms + 1)
check('dashboard groups by department', after.employeesByDepartment.some((d) => d.label === 'Smoke Dash Dept' && d.count === 1))
check('dashboard lists every status', after.manpowerFormsByStatus.map((s) => s.label).join() === 'Pending,Approved,Rejected')
check('dashboard has 12 months ending with this one', after.hiresByMonth.length === 12 && after.hiresByMonth[11].count === before.hiresByMonth[11].count + 1)
check('employee role cannot read dashboard (403)', (await send('GET', '/api/dashboard', employee.token)).status === 403)

check('deactivate position (204)', (await send('DELETE', `/api/positions/${lead.id}`, token)).status === 204)
check('cannot assign a deactivated position (400)', (await send('POST', '/api/employees', token, { ...person, employeeNumber: 'SMOKE-4', email: 'four@gendiesel.local', positionId: lead.id })).status === 400)

const leave = { title: 'Smoke Vacation', isPaid: true }
const createdLeave = await send('POST', '/api/leave-types', token, leave)
check('create leave type (201)', createdLeave.status === 201)
const vacation = await createdLeave.json()
check('leave type has GUID, paid flag, audit fields', guid.test(vacation.id) && vacation.isPaid === true && vacation.isActive && vacation.dateCreated.endsWith('Z') && vacation.dateUpdated === null)
check('duplicate leave type in another case is 409', (await send('POST', '/api/leave-types', token, { ...leave, title: 'SMOKE vacation' })).status === 409)
check('blank leave title is 400', (await send('POST', '/api/leave-types', token, { ...leave, title: ' ' })).status === 400)
check('leave type without isPaid is 400', (await send('POST', '/api/leave-types', token, { title: 'Smoke Sick' })).status === 400)
const leavePath = `/api/leave-types/${vacation.id}`
const unpaid = await (await send('PUT', leavePath, token, { ...leave, isPaid: false, isActive: true })).json()
check('update leave type', unpaid.isPaid === false && unpaid.dateUpdated !== null)
check('an unpaid leave type cannot be deleted (409)', (await send('DELETE', leavePath, token)).status === 409)
check('nor deactivated by an update (409)', (await send('PUT', leavePath, token, { ...leave, isPaid: false, isActive: false })).status === 409)
check('paid flag survives a reload', (await (await send('GET', leavePath, token)).json()).isPaid === false)
await send('PUT', leavePath, token, { ...leave, isPaid: true, isActive: true })
check('leave type search', (await find('/api/leave-types', 'VACAT')).totalCount === 1)
check('employee role can list leave types', (await send('GET', '/api/leave-types', employee.token)).status === 200)
check('employee role cannot create leave types (403)', (await send('POST', '/api/leave-types', employee.token, { title: 'Nope', isPaid: true })).status === 403)
check('deactivate leave type (204)', (await send('DELETE', leavePath, token)).status === 204)
const activeLeaves = await (await send('GET', '/api/leave-types', token)).json()
const allLeaves = await (await send('GET', '/api/leave-types?includeInactive=true', token)).json()
check('deactivated leave type is only inactive', activeLeaves.totalCount === 0 && allLeaves.totalCount === 1)

const document = { documentTitle: 'Smoke NBI Clearance', isRequired: true }
const createdDocument = await send('POST', '/api/onboardings', token, document)
check('create onboarding document (201)', createdDocument.status === 201)
const clearance = await createdDocument.json()
check('onboarding document has GUID, required flag, audit fields', guid.test(clearance.id) && clearance.isRequired === true && clearance.isActive && clearance.dateCreated.endsWith('Z') && clearance.dateUpdated === null)
check('duplicate onboarding document in another case is 409', (await send('POST', '/api/onboardings', token, { ...document, documentTitle: 'SMOKE nbi clearance' })).status === 409)
check('blank document title is 400', (await send('POST', '/api/onboardings', token, { ...document, documentTitle: ' ' })).status === 400)
check('onboarding document without isRequired is 400', (await send('POST', '/api/onboardings', token, { documentTitle: 'Smoke Resume' })).status === 400)
const documentPath = `/api/onboardings/${clearance.id}`
const optional = await (await send('PUT', documentPath, token, { ...document, isRequired: false, isActive: true })).json()
check('update onboarding document', optional.isRequired === false && optional.dateUpdated !== null)
check('required flag survives a reload', (await (await send('GET', documentPath, token)).json()).isRequired === false)
check('onboarding document search', (await find('/api/onboardings', 'CLEAR')).totalCount === 1)
check('employee role can list onboarding documents', (await send('GET', '/api/onboardings', employee.token)).status === 200)
check('employee role cannot create onboarding documents (403)', (await send('POST', '/api/onboardings', employee.token, { documentTitle: 'Nope', isRequired: true })).status === 403)
check('deactivate onboarding document (204)', (await send('DELETE', documentPath, token)).status === 204)
const activeDocuments = await (await send('GET', '/api/onboardings', token)).json()
const allDocuments = await (await send('GET', '/api/onboardings?includeInactive=true', token)).json()
check('deactivated onboarding document is only inactive', activeDocuments.totalCount === 0 && allDocuments.totalCount === 1)

// Audit log. An entry is saved just after its response is sent, so give the last one a moment.
const auditInput = { title: 'Smoke Audit Leave', isPaid: true, password: 'Never-Store-1!', nested: { accessToken: 'never-store' } }
const audited = await (await send('POST', '/api/leave-types', token, auditInput)).json()
await send('GET', `/api/leave-types/${audited.id}`, token)
await send('PUT', `/api/leave-types/${audited.id}`, token, { title: 'Smoke Audit Leave', isPaid: false, isActive: true })
await send('PUT', `/api/leave-types/${audited.id}`, token, { title: 'Smoke Audit Leave', isPaid: true, isActive: true })
await send('DELETE', `/api/leave-types/${audited.id}`, employee.token)
await send('DELETE', `/api/leave-types/${audited.id}`, token)
await new Promise((resolve) => setTimeout(resolve, 1500))
const logs = (await find('/api/audit-logs', audited.id)).items
const logged = (action, status) => logs.find((a) => a.action === action && a.statusCode === status)
check('audit log records read, update and delete', Boolean(logged('Read', 200) && logged('Update', 200) && logged('Delete', 204)))
check('audit log records a refused delete', Boolean(logged('Delete', 403)))
check('audit entry names the user', guid.test(logged('Delete', 204)?.userId) && logged('Delete', 204).userEmail === email)
check('audit entry names the employee', guid.test(logged('Delete', 403)?.employeeId))
check('audit entry keeps the JSON body', logs.some((a) => a.action === 'Update' && JSON.parse(a.requestBody).isPaid === false))
const everything = (await find('/api/audit-logs', 'leave-types')).items
const create = everything.find((a) => a.action === 'Create' && a.statusCode === 201 && a.requestBody.includes('Smoke Audit'))
check('audit log records a create with secrets masked', create?.requestBody.includes('"password":"***"') && !create.requestBody.includes('ever-store') && !create.requestBody.includes('Never-Store'))
const logins = (await (await send('GET', '/api/audit-logs?search=login&rowsPerPage=100', token)).json()).items
check('audit log records sign-ins without the password', logins.length > 0 && logins.every((a) => a.action === 'Login' && !a.requestBody?.includes(password)))
check('a failed sign-in is not pinned on the account', logins.some((a) => a.statusCode === 401 && a.userId === null))
check('audit log searches by response code', (await find('/api/audit-logs', '403')).items.some((a) => a.statusCode === 403))
check('only an admin reads the audit log (403)', (await send('GET', '/api/audit-logs', hr.token)).status === 403)
check('audit entries cannot be deleted', (await send('DELETE', `/api/audit-logs/${logs[0].id}`, token)).status >= 400)

// Page views. Two different records' edit screens count as one screen.
const view = (path, as = token) => send('POST', '/api/pages/views', as, { path })
check('a page view is recorded (204)', (await view(`/departments/${crypto.randomUUID()}/edit`)).status === 204)
check('any signed-in user records views', (await view(`/departments/${crypto.randomUUID()}/edit`, employee.token)).status === 204)
const viewed = (await find('/api/pages', 'departments')).items.find((p) => p.path === '/departments/:id/edit')
check('page views are counted per screen', guid.test(viewed?.id) && viewed.views === 2 && viewed.dateUpdated !== null)
await Promise.all(Array.from({ length: 8 }, () => view('/smoke-screen')))
check('views at the same moment are all counted', (await find('/api/pages', 'smoke-screen')).items[0]?.views === 8)
check('a path that is not a screen is refused (400)', (await view('/<script>')).status === 400)
check('only an admin reads page views (403)', (await send('GET', '/api/pages', hr.token)).status === 403)
await new Promise((resolve) => setTimeout(resolve, 1500))
check('page views stay out of the audit log', (await find('/api/audit-logs', 'pages/views')).totalCount === 0)


// Leave: balances, applying, the manager's notification and approval.
{
const bossPassword = `Aa1!${randomBytes(8).toString('hex')}`
const boss = await (await send('POST', '/api/employees', token, together('SMOKE-BOSS', 'smoke.boss@gendiesel.local', { account: { password: bossPassword, roleId: roleId('Manager') } }))).json()
const bossSession = await session({ email: boss.email, password: bossPassword })
const reporting = await send('PUT', `/api/employees/${holder.id}`, token, { ...holderInput, email: 'smoke.moved@gendiesel.local', managerId: boss.id, isActive: true })
check('the employee account reports to the manager account', (await reporting.json()).managerId === boss.id)
check('me names the employee record', (await (await call('/api/auth/me', { token: employee.token })).json()).employeeId === holder.id)

const sickLeave = await (await send('POST', '/api/leave-types', token, { title: 'Smoke Sick', isPaid: true })).json()
const balanceInput = { employeeId: holder.id, leaveTypeId: sickLeave.id, availableBalance: 5.5 }
const balanceMade = await send('POST', '/api/leave-balances', token, balanceInput)
const balance = await balanceMade.json()
check('create leave balance (201)', balanceMade.status === 201 && guid.test(balance.id) && balance.availableBalance === 5.5 && balance.isActive)
check('a second balance of the same type is 409', (await send('POST', '/api/leave-balances', token, balanceInput)).status === 409)
check('a negative balance is 400', (await send('POST', '/api/leave-balances', token, { ...balanceInput, availableBalance: -1 })).status === 400)
const bossBalance = await (await send('POST', '/api/leave-balances', token, { ...balanceInput, employeeId: boss.id })).json()
const ownBalances = await (await send('GET', '/api/leave-balances', employee.token)).json()
check('an employee sees only their own balance', ownBalances.totalCount === 1 && ownBalances.items[0].id === balance.id)
check('and cannot open another (404)', (await send('GET', `/api/leave-balances/${bossBalance.id}`, employee.token)).status === 404)
check('employee role cannot set balances (403)', (await send('POST', '/api/leave-balances', employee.token, balanceInput)).status === 403)

const bossHub = new HubConnectionBuilder()
  .withUrl(base + '/hubs/notifications', { accessTokenFactory: () => bossSession.token })
  .configureLogging(LogLevel.None)
  .build()
const pushed = new Promise((resolve) => {
  bossHub.on('NotificationSaved', () => resolve(true))
  setTimeout(() => resolve(false), 10000)
})
await bossHub.start()

const forms = '/api/leave-request-forms'
const apply = { employeeId: boss.id, leaveTypeId: sickLeave.id, status: 'Approved', notes: 'Flu', dates: [{ date: '2027-03-02' }, { date: '2027-03-01', notes: 'Morning' }] }
const applied = await send('POST', forms, employee.token, apply)
const filed = await applied.json()
check('an employee files for leave for themselves, as Pending', applied.status === 201 && filed.employeeId === holder.id && filed.status === 'Pending')
check('with its dates in order, Pending too', filed.dates.map((d) => `${d.date} ${d.status}`).join() === '2027-03-01 Pending,2027-03-02 Pending' && /^\d{4}-\d{2}-\d{2}$/.test(filed.dateFiled))
check('the signed-in manager is told at once', await pushed)
await bossHub.stop()
const told = await (await send('GET', '/api/notifications', bossSession.token)).json()
check('and keeps a notification of it', told.length === 1 && !told[0].isRead && told[0].leaveRequestFormId === filed.id && told[0].message.includes('Smoke Sick for 2 days from 1 Mar 2027'))
check('the employee is not sent it', (await (await send('GET', '/api/notifications', employee.token)).json()).length === 0)
check('leave without dates is 400', (await send('POST', forms, employee.token, { ...apply, dates: [] })).status === 400)
check('the same date twice is 400', (await send('POST', forms, employee.token, { ...apply, dates: [{ date: '2027-03-05' }, { date: '2027-03-05' }] })).status === 400)
check('a status that does not exist is 400', (await send('POST', forms, token, { ...apply, status: 'Maybe' })).status === 400)

const requestPath = `${forms}/${filed.id}`
check('the manager sees the request', (await (await send('GET', forms, bossSession.token)).json()).items.some((f) => f.id === filed.id))
const change = { leaveTypeId: sickLeave.id, dates: [{ date: '2027-03-01' }, { date: '2027-03-03' }] }
check('but cannot rewrite it (404)', (await send('PUT', requestPath, bossSession.token, change)).status === 404)
const changed = await (await send('PUT', requestPath, employee.token, { ...change, status: 'Approved' })).json()
check('the owner changes the dates while pending', changed.status === 'Pending' && changed.dates.map((d) => d.date).join() === '2027-03-01,2027-03-03')

const approve = (as, employeeId = holder.id) => send('POST', `${requestPath}/approve`, as, { employeeId })
check('nobody approves their own as an employee (403)', (await approve(employee.token)).status === 403)
check('another employee id does not find the request (404)', (await approve(token, boss.id)).status === 404)
const approved = await (await approve(bossSession.token)).json()
check('the manager approves it, dates and all', approved.status === 'Approved' && approved.dates.every((d) => d.status === 'Approved'))
const daysLeft = async (id = balance.id) => (await (await send('GET', `/api/leave-balances/${id}`, token)).json()).availableBalance
check('approval takes the days off the balance', await daysLeft() === 3.5 && approved.dates.every((d) => !d.isUnpaid))
check('approving twice is 409', (await approve(bossSession.token)).status === 409)
check('an approved request cannot be changed by its owner (409)', (await send('PUT', requestPath, employee.token, change)).status === 409)
check('or cancelled by them (409)', (await send('DELETE', requestPath, employee.token)).status === 409)
const again = await (await send('PUT', requestPath, token, { ...change, dates: [{ date: '2027-03-01' }, { date: '2027-03-02' }] })).json()
check('HR can put a removed date back', again.dates.map((d) => d.date).join() === '2027-03-01,2027-03-02')
check('changing dates of approved leave keeps the balance right', await daysLeft() === 3.5)
await send('PUT', requestPath, token, { ...change, status: 'Rejected', dates: again.dates })
check('rejecting gives the days back', await daysLeft() === 5.5)
await send('PUT', requestPath, token, { ...change, status: 'Approved', dates: again.dates.map((d) => ({ date: d.date, status: 'Approved' })) })
check('approving again takes them once', await daysLeft() === 3.5)
check('cancelling approved leave (204)', (await send('DELETE', requestPath, token)).status === 204)
check('gives the days back too', await daysLeft() === 5.5)

const theirs = await (await send('POST', forms, token, { ...apply, status: undefined })).json()
check('HR and admins file for anyone', theirs.employeeId === boss.id)
check("an employee cannot open someone else's request (404)", (await send('GET', `${forms}/${theirs.id}`, employee.token)).status === 404)
const pendingOwn = await (await send('POST', forms, employee.token, { ...apply, dates: [{ date: '2027-04-01' }] })).json()
await send('DELETE', `/api/employees/${holder.id}`, token)
const blocked = await send('POST', `${forms}/${pendingOwn.id}/approve`, bossSession.token, { employeeId: holder.id })
check('leave of an inactive employee is not approved (400)', blocked.status === 400)
await send('PUT', `/api/employees/${holder.id}`, token, { ...holderInput, email: 'smoke.moved@gendiesel.local', managerId: boss.id, isActive: true })
check('the owner cancels a pending request (204)', (await send('DELETE', `${forms}/${pendingOwn.id}`, employee.token)).status === 204)

check('marking notifications read (204)', (await send('POST', '/api/notifications/read', bossSession.token, {})).status === 204)
check('leaves none unread', (await (await send('GET', '/api/notifications', bossSession.token)).json()).every((n) => n.isRead))
check('leave requests search by leave type', (await find(forms, 'smoke sick')).totalCount >= 1)

// Leave without pay: what the balance cannot cover, and anything of an unpaid type.
await send('PUT', `/api/leave-balances/${balance.id}`, token, { ...balanceInput, availableBalance: 1.5, isActive: true })
const approveForm = async (body) => {
  const made = await (await send('POST', forms, employee.token, body)).json()
  return { made, response: await send('POST', `${forms}/${made.id}/approve`, bossSession.token, { employeeId: holder.id }) }
}
const dates = (...days) => days.map((day) => ({ date: `2027-06-0${day}` }))
const short = await approveForm({ leaveTypeId: sickLeave.id, dates: dates(1, 2, 3) })
const partly = await short.response.json()
check('days the balance cannot cover are without pay', partly.dates.map((d) => d.isUnpaid).join() === 'false,true,true' && await daysLeft() === 0.5)
const lwopPath = `${forms}/${partly.id}`
check('leave without pay cannot be deleted, even by an admin (409)', (await send('DELETE', lwopPath, token)).status === 409)
const lwopChange = { leaveTypeId: sickLeave.id, dates: dates(1, 2, 3) }
check('nor rejected (409)', (await send('PUT', lwopPath, token, { ...lwopChange, status: 'Rejected' })).status === 409)
check('nor deactivated (409)', (await send('PUT', lwopPath, token, { ...lwopChange, isActive: false })).status === 409)
check('nor have its dates removed (409)', (await send('PUT', lwopPath, token, { ...lwopChange, dates: dates(1) })).status === 409)
check('but its notes can still change', (await send('PUT', lwopPath, token, { ...lwopChange, notes: 'Seen by payroll' })).status === 200 && await daysLeft() === 0.5)

const lwopType = await (await send('POST', '/api/leave-types', token, { title: 'Smoke LWOP', isPaid: false })).json()
const unpaidLeave = await approveForm({ leaveTypeId: lwopType.id, dates: dates(8) })
const unpaidForm = await unpaidLeave.response.json()
check('unpaid leave needs no balance and is recorded as LWOP', unpaidForm.dates[0].isUnpaid === true)
check('a used unpaid type cannot be made paid (409)', (await send('PUT', `/api/leave-types/${lwopType.id}`, token, { title: 'Smoke LWOP', isPaid: true, isActive: true })).status === 409)

const noBalanceType = await (await send('POST', '/api/leave-types', token, { title: 'Smoke Unset', isPaid: true })).json()
const noBalance = await approveForm({ leaveTypeId: noBalanceType.id, dates: dates(9) })
check('paid leave without a balance is not approved (409)', noBalance.response.status === 409)
check('and stays pending', (await (await send('GET', `${forms}/${noBalance.made.id}`, token)).json()).status === 'Pending')

// Two people approving at the same moment take the day once.
await send('PUT', `/api/leave-balances/${balance.id}`, token, { ...balanceInput, availableBalance: 5, isActive: true })
const racing = await (await send('POST', forms, employee.token, { leaveTypeId: sickLeave.id, dates: dates(5) })).json()
const both = await Promise.all([bossSession.token, token].map((as) => send('POST', `${forms}/${racing.id}/approve`, as, { employeeId: holder.id })))
check('approving twice at once deducts once', both.map((r) => r.status).sort().join() === '200,409' && await daysLeft() === 4)
}
