import { IsInt, IsOptional, IsString, MaxLength, Min } from "class-validator";

export class CreateConversationDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  title?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  modelId?: number;
}