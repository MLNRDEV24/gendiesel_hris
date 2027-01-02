namespace GendieselHRIS.Api.Common.Auth;

public static class Roles
{
    public const string Admin = "Admin";
    public const string HR = "HR";
    public const string Manager = "Manager";
    public const string Employee = "Employee";

    public static readonly string[] All = [Admin, HR, Manager, Employee];

    /// <summary>Who may see and handle manpower requisition forms.</summary>
    public static readonly string[] ManpowerForms = [Admin, HR, Manager];
}
