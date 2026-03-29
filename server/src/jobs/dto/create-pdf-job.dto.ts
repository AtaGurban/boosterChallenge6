import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreatePdfJobDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  text!: string;
}
