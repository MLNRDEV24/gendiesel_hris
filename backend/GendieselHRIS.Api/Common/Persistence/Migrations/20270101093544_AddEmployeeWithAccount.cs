using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GendieselHRIS.Api.Common.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddEmployeeWithAccount : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "WithAccount",
                table: "Employees",
                type: "boolean",
                nullable: false,
                computedColumnSql: "\"UserId\" IS NOT NULL",
                stored: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "WithAccount",
                table: "Employees");
        }
    }
}
