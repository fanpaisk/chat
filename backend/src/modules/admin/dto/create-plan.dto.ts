import { IsInt, IsOptional, IsString, IsIn, MaxLength, Min } from "class-validator";

export class CreatePlanDto {
  @IsString()
  @MaxLength(64)
  planName!: string;

  @IsInt()
  @Min(1)
  amountCent!: number;

  @IsInt()
  @Min(1)
  durationDays!: number;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;

  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @IsOptional()
  @IsIn(["ENABLED", "DISABLED"])
  status?: "ENABLED" | "DISABLED";
}