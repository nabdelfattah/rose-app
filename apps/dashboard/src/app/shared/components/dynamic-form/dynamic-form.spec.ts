import { ComponentFixture, TestBed } from "@angular/core/testing";
import { FormControl, Validators, ValidatorFn } from "@angular/forms";
import { DynamicForm } from "./dynamic-form";
import { DynamicField } from "./model/dynamic-field.interface";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("DynamicForm", () => {
  let component: DynamicForm;
  let fixture: ComponentFixture<DynamicForm>;

  // Helper to create test fields
  const createField = (
    name: string,
    overrides: Partial<DynamicField> = {},
  ): DynamicField =>
    ({
      name,
      type: "text",
      ...overrides,
    }) as DynamicField;

  const setFields = (fields: DynamicField[]) => {
    fixture.componentRef.setInput("fields", fields);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DynamicForm],
    })
      .overrideComponent(DynamicForm, {
        set: { template: "" },
      })
      .compileComponents();

    fixture = TestBed.createComponent(DynamicForm);
    component = fixture.componentInstance;

    fixture.componentRef.setInput("fields", []);
    fixture.componentRef.setInput("buttonLabel", "Submit");

    fixture.detectChanges();
  });

  describe("Component Creation", () => {
    it("should create", () => {
      expect(component).toBeTruthy();
    });

    it("should initialize submitted as false", () => {
      expect(component.submitted()).toBe(false);
    });

    it("should initialize an empty form", () => {
      expect(component.form()).toBeTruthy();
      expect(Object.keys(component.form().controls).length).toBe(0);
    });
  });

  // Build Form
  describe("Form Building", () => {
    it("should create controls dynamically from fields", () => {
      setFields([
        createField("name"),
        createField("email"),
        createField("password"),
      ]);

      expect(Object.keys(component.form().controls)).toEqual([
        "name",
        "email",
        "password",
      ]);
    });

    it("should initialize controls with null when no defaultValue is provided", () => {
      setFields([createField("name")]);

      expect(component.getControl("name").value).toBeNull();
    });

    it("should initialize controls with their default values", () => {
      setFields([
        createField("name", { defaultValue: "Mahmoud" }),
        createField("age", { defaultValue: 25 }),
      ]);

      expect(component.getControl("name").value).toBe("Mahmoud");
      expect(component.getControl("age").value).toBe(25);
    });

    it("should create disabled controls when disabled is true", () => {
      setFields([
        createField("name", { disabled: true }),
        createField("email", { disabled: false }),
      ]);

      expect(component.getControl("name").disabled).toBe(true);
      expect(component.getControl("email").enabled).toBe(true);
    });

    it("should create enabled controls by default", () => {
      setFields([createField("name")]);

      expect(component.getControl("name").enabled).toBe(true);
    });

    it("should rebuild the form when fields change", () => {
      setFields([createField("name")]);

      expect(component.form().contains("name")).toBe(true);

      setFields([createField("email")]);

      expect(component.form().contains("name")).toBe(false);
      expect(component.form().contains("email")).toBe(true);
    });
  });

  // Validations
  describe("Validators", () => {
    it("should apply required validator", () => {
      setFields([
        createField("name", {
          validators: { required: true },
        }),
      ]);

      const control = component.getControl("name");

      expect(control.hasValidator(Validators.required)).toBe(true);
      expect(control.invalid).toBe(true);

      control.setValue("Mahmoud");

      expect(control.valid).toBe(true);
    });

    it("should apply min validator", () => {
      setFields([
        createField("age", {
          validators: { min: 18 },
        }),
      ]);

      const control = component.getControl("age");

      control.setValue(17);
      expect(control.hasError("min")).toBe(true);

      control.setValue(18);
      expect(control.valid).toBe(true);
    });

    it("should apply max validator", () => {
      setFields([
        createField("age", {
          validators: { max: 60 },
        }),
      ]);

      const control = component.getControl("age");

      control.setValue(61);
      expect(control.hasError("max")).toBe(true);

      control.setValue(60);
      expect(control.valid).toBe(true);
    });

    it("should apply minLength validator", () => {
      setFields([
        createField("password", {
          validators: { minLength: 8 },
        }),
      ]);

      const control = component.getControl("password");

      control.setValue("1234567");
      expect(control.hasError("minlength")).toBe(true);

      control.setValue("12345678");
      expect(control.valid).toBe(true);
    });

    it("should apply maxLength validator", () => {
      setFields([
        createField("username", {
          validators: { maxLength: 10 },
        }),
      ]);

      const control = component.getControl("username");

      control.setValue("12345678901");
      expect(control.hasError("maxlength")).toBe(true);

      control.setValue("Mahmoud");
      expect(control.valid).toBe(true);
    });

    it("should apply pattern validator", () => {
      setFields([
        createField("email", {
          validators: {
            pattern: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
          },
        }),
      ]);

      const control = component.getControl("email");

      control.setValue("invalid-email");
      expect(control.hasError("pattern")).toBe(true);

      control.setValue("test@example.com");
      expect(control.valid).toBe(true);
    });

    it("should apply custom validators", () => {
      const customValidator: ValidatorFn = (control) =>
        control.value === "allowed" ? null : { forbiddenValue: true };

      setFields([
        createField("username", {
          validators: {
            custom: [customValidator],
          },
        }),
      ]);

      const control = component.getControl("username");

      control.setValue("not-allowed");
      expect(control.hasError("forbiddenValue")).toBe(true);

      control.setValue("allowed");
      expect(control.valid).toBe(true);
    });

    it("should apply multiple validators together", () => {
      setFields([
        createField("age", {
          validators: {
            required: true,
            min: 18,
            max: 60,
          },
        }),
      ]);

      const control = component.getControl("age");

      expect(control.hasError("required")).toBe(true);

      control.setValue(15);
      expect(control.hasError("min")).toBe(true);

      control.setValue(65);
      expect(control.hasError("max")).toBe(true);

      control.setValue(25);
      expect(control.valid).toBe(true);
    });

    it("should work without validators configuration", () => {
      setFields([createField("name")]);

      const control = component.getControl("name");

      control.setValue(null);

      expect(control.valid).toBe(true);
      expect(control.errors).toBeNull();
    });
  });

  // Controls
  describe("getControl", () => {
    it("should return the correct FormControl", () => {
      setFields([createField("name"), createField("email")]);

      const control = component.getControl("name");

      expect(control).toBeInstanceOf(FormControl);
      expect(control).toBe(component.form().controls["name"]);
    });
  });

  // Submit Form
  describe("onSubmit", () => {
    it("should emit form values when the form is valid", () => {
      setFields([
        createField("name", {
          validators: { required: true },
        }),
        createField("email", {
          validators: { required: true },
        }),
      ]);

      component.getControl("name").setValue("Mahmoud");
      component.getControl("email").setValue("test@example.com");

      let emittedValue: Record<string, any> | undefined;

      component.formSubmit.subscribe((value) => {
        emittedValue = value;
      });

      component.onSubmit();

      expect(component.submitted()).toBe(true);

      expect(emittedValue).toEqual({
        name: "Mahmoud",
        email: "test@example.com",
      });
    });

    it("should not emit values when the form is invalid", () => {
      setFields([
        createField("name", {
          validators: { required: true },
        }),
      ]);

      let emitted = false;

      component.formSubmit.subscribe(() => {
        emitted = true;
      });

      component.onSubmit();

      expect(emitted).toBe(false);
      expect(component.form().invalid).toBe(true);
    });

    it("should mark all controls as touched on submit", () => {
      setFields([
        createField("name", {
          validators: { required: true },
        }),
        createField("email", {
          validators: { required: true },
        }),
      ]);

      component.onSubmit();

      expect(component.getControl("name").touched).toBe(true);
      expect(component.getControl("email").touched).toBe(true);
    });

    it("should set submitted to true after submit", () => {
      setFields([createField("name")]);

      component.onSubmit();

      expect(component.submitted()).toBe(true);
    });

    it("should include disabled controls in emitted values", () => {
      setFields([
        createField("name", {
          defaultValue: "Mahmoud",
        }),
        createField("role", {
          defaultValue: "ADMIN",
          disabled: true,
        }),
      ]);

      let emittedValue: Record<string, any> | undefined;

      component.formSubmit.subscribe((value) => {
        emittedValue = value;
      });

      component.onSubmit();

      expect(emittedValue).toEqual({
        name: "Mahmoud",
        role: "ADMIN",
      });
    });
  });

  // Layout
  describe("getSpanClass", () => {
    it("should return correct class for span 1", () => {
      expect(component.getSpanClass(1)).toBe("md:col-span-1");
    });

    it("should return correct class for span 2", () => {
      expect(component.getSpanClass(2)).toBe("md:col-span-2");
    });

    it("should return correct class for span 3", () => {
      expect(component.getSpanClass(3)).toBe("md:col-span-3");
    });

    it("should return correct class for span 4", () => {
      expect(component.getSpanClass(4)).toBe("md:col-span-4");
    });

    it("should return correct class for span 6", () => {
      expect(component.getSpanClass(6)).toBe("md:col-span-6");
    });

    it("should return correct class for span 12", () => {
      expect(component.getSpanClass(12)).toBe("md:col-span-12");
    });

    it("should return span 12 by default", () => {
      expect(component.getSpanClass()).toBe("md:col-span-12");
    });

    it("should return span 12 for unsupported values", () => {
      expect(component.getSpanClass(5)).toBe("md:col-span-12");
      expect(component.getSpanClass(8)).toBe("md:col-span-12");
      expect(component.getSpanClass(10)).toBe("md:col-span-12");
    });
  });
});
