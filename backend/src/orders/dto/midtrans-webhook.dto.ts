import { IsOptional, IsString } from 'class-validator';

export class MidtransWebhookDto {
  @IsString()
  order_id: string;

  @IsString()
  status_code: string;

  @IsString()
  gross_amount: string;

  @IsString()
  signature_key: string;

  @IsString()
  transaction_status: string;

  @IsString()
  @IsOptional()
  fraud_status?: string;

  @IsString()
  @IsOptional()
  transaction_id?: string;

  @IsString()
  @IsOptional()
  payment_type?: string;
}
