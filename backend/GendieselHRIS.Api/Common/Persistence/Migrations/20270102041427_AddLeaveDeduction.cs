using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GendieselHRIS.Api.Common.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddLeaveDeduction : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "ChargedBalanceId",
                table: "LeaveDates",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsUnpaid",
                table: "LeaveDates",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.CreateIndex(
                name: "IX_LeaveDates_ChargedBalanceId",
                table: "LeaveDates",
                column: "ChargedBalanceId");

            migrationBuilder.AddForeignKey(
                name: "FK_LeaveDates_LeaveBalances_ChargedBalanceId",
                table: "LeaveDates",
                column: "ChargedBalanceId",
                principalTable: "LeaveBalances",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_LeaveDates_LeaveBalances_ChargedBalanceId",
                table: "LeaveDates");

            migrationBuilder.DropIndex(
                name: "IX_LeaveDates_ChargedBalanceId",
                table: "LeaveDates");

            migrationBuilder.DropColumn(
                name: "ChargedBalanceId",
                table: "LeaveDates");

            migrationBuilder.DropColumn(
                name: "IsUnpaid",
                table: "LeaveDates");
        }
    }
}
