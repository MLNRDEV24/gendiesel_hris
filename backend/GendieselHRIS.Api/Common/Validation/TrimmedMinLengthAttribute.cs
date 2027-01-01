using System.ComponentModel.DataAnnotations;

namespace GendieselHRIS.Api.Common.Validation;

/// <summary>A minimum length that spaces at either end do not count towards.</summary>
public sealed class TrimmedMinLengthAttribute(int length)
    : ValidationAttribute("{0} needs at least {1} characters.")
{
    public override bool IsValid(object? value) => value is not string text || text.Trim().Length >= length;

    public override string FormatErrorMessage(string name) => string.Format(ErrorMessageString, name, length);
}
