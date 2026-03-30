import { IsInt, Min } from "class-validator";

export class MockCompletePaymentDto {
  @IsInt()
  @Min(1)
  orderId!: number;
}