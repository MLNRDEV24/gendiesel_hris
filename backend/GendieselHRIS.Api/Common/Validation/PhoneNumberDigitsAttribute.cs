using System.ComponentModel.DataAnnotations;

namespace GendieselHRIS.Api.Common.Validation;

/// <summary>A phone number: digits, spaces and + - ( ) . with at least a given number of digits.</summary>
public sealed class PhoneNumberDigitsAttribute(int minimumDigits)
    : ValidationAttribute("{0} needs at least {1} digits, using only numbers, spaces and + - ( ) .")
{
    public override bool IsValid(object? value) =>
        value is not string text
        || (text.All(c => char.IsAsciiDigit(c) || " +-().".Contains(c))
            && text.Count(char.IsAsciiDigit) >= minimumDigits);

    public override string FormatErrorMessage(string name) =>
        string.Format(ErrorMessageString, name, minimumDigits);
}
