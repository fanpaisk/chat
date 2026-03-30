import { IsNotEmpty, IsString, Matches, MaxLength, MinLength } from "class-validator";

export class CheckUsernameDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(64)
  @Matches(/^[a-zA-Z0-9_]+$/, {
    message: "用户名只能包含字母、数字和下划线",
  })
  username!: string;
}