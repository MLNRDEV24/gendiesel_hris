using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GendieselHRIS.Api.Common.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddPositions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Positions",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Name = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Description = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    DateCreated = table.Column<DateTime>(type: "datetime2", nullable: false),
                    DateUpdated = table.Column<DateTime>(type: "datetime2", nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Positions", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Positions_Name",
                table: "Positions",
                column: "Name",
                unique: true);

            migrationBuilder.AddColumn<Guid>(
                name: "PositionId",
                table: "Employees",
                type: "uniqueidentifier",
                nullable: true);

            // Turn the typed-in position text into rows, and point each employee at theirs.
            migrationBuilder.Sql("""
                INSERT INTO [Positions] ([Id], [Name], [DateCreated], [IsActive])
                SELECT NEWID(), [Names].[Position], SYSUTCDATETIME(), 1
                FROM (SELECT DISTINCT [Position] FROM [Employees]) AS [Names];
                """);

            migrationBuilder.Sql("""
                UPDATE [e] SET [e].[PositionId] = [p].[Id]
                FROM [Employees] AS [e]
                INNER JOIN [Positions] AS [p] ON [p].[Name] = [e].[Position];
                """);

            migrationBuilder.AlterColumn<Guid>(
                name: "PositionId",
                table: "Employees",
                type: "uniqueidentifier",
                nullable: false,
                oldClrType: typeof(Guid),
                oldType: "uniqueidentifier",
                oldNullable: true);

            migrationBuilder.DropColumn(
                name: "Position",
                table: "Employees");

            migrationBuilder.CreateIndex(
                name: "IX_Employees_PositionId",
                table: "Employees",
                column: "PositionId");

            migrationBuilder.AddForeignKey(
                name: "FK_Employees_Positions_PositionId",
                table: "Employees",
                column: "PositionId",
                principalTable: "Positions",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Position",
                table: "Employees",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: false,
                defaultValue: "");

            migrationBuilder.Sql("""
                UPDATE [e] SET [e].[Position] = [p].[Name]
                FROM [Employees] AS [e]
                INNER JOIN [Positions] AS [p] ON [p].[Id] = [e].[PositionId];
                """);

            migrationBuilder.DropForeignKey(
                name: "FK_Employees_Positions_PositionId",
                table: "Employees");

            migrationBuilder.DropIndex(
                name: "IX_Employees_PositionId",
                table: "Employees");

            migrationBuilder.DropColumn(
                name: "PositionId",
                table: "Employees");

            migrationBuilder.DropTable(
                name: "Positions");
        }
    }
}
