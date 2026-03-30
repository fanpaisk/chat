import { IsInt, IsOptional, IsString, IsIn, MaxLength, Min } from "class-validator";

export class UpdateModelDto {
  @IsOptional()
  @IsString()
  @MaxLength(128)
  modelName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  baseUrl?: string;

  @IsOptional()
  @IsString()
  apiKey?: string;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  modelCode?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @IsOptional()
  @IsIn(["ENABLED", "DISABLED"])
  status?: "ENABLED" | "DISABLED";
}
