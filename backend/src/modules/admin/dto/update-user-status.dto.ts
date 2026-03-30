import { IsIn } from "class-validator";

export class UpdateUserStatusDto {
  @IsIn(["ACTIVE", "DISABLED", "LOCKED"])
  accountStatus!: "ACTIVE" | "DISABLED" | "LOCKED";
}