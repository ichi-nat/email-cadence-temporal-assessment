import { IsArray, IsNotEmpty, IsString, Validate } from "class-validator";
import type { CadenceStep } from "@repo/contracts";
import { StepsArrayValidator } from "./steps.validator";

export class CreateCadenceDto {
  @IsString()
  @IsNotEmpty()
  id!: string;

  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsArray()
  @Validate(StepsArrayValidator)
  steps!: CadenceStep[];
}

export class UpdateCadenceDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsArray()
  @Validate(StepsArrayValidator)
  steps!: CadenceStep[];
}
