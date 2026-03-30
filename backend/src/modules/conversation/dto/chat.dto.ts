import { IsInt, IsOptional, IsString, MaxLength, Min } from "class-validator";

export class ChatDto {
  @IsString()
  @MaxLength(10000)
  content!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  modelId?: number;
}