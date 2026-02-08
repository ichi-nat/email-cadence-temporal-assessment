import { ValidatorConstraint, ValidatorConstraintInterface, ValidationArguments } from "class-validator";
import { assertIsSteps } from "@repo/contracts";

@ValidatorConstraint({ name: "StepsArrayValidator", async: false })
export class StepsArrayValidator implements ValidatorConstraintInterface {
  validate(value: unknown) {
    try {
      assertIsSteps(value);
      return true;
    } catch {
      return false;
    }
  }

  defaultMessage(args: ValidationArguments) {
    try {
      assertIsSteps(args.value);
      return "Invalid steps";
    } catch (e: any) {
      return e?.message ?? "Invalid steps";
    }
  }
}
