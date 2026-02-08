import { IsArray, IsEmail, IsString, MinLength, Validate } from "class-validator";
import type { CadenceStep } from "@repo/contracts";
import { StepsArrayValidator } from "./steps.validator";

export class CreateEnrollmentDto {
  @IsString()
  @MinLength(1)
  cadenceId!: string;

  @IsEmail()
  contactEmail!: string;
}

export class UpdateCadenceStepsDto {
  @IsArray()
  @Validate(StepsArrayValidator)
  steps!: CadenceStep[];
}
