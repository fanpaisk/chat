import { IsInt, IsOptional, IsString, IsIn, MaxLength, Min } from "class-validator";

export class CreateModelDto {
  @IsString()
  @MaxLength(128)
  modelName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  providerName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  providerCode?: string;

  @IsString()
  @MaxLength(512)
  baseUrl!: string;

  @IsOptional()
  @IsString()
  apiKey?: string;

  @IsString()
  @MaxLength(128)
  modelCode!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @IsOptional()
  @IsIn(["ENABLED", "DISABLED"])
  status?: "ENABLED" | "DISABLED";
}
