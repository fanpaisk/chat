import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from "class-validator";

export class GrantMemberDto {
  @IsInt()
  @Min(1)
  @Max(3650)
  durationDays!: number;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  remark?: string;
}