import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { DynamicField } from './model/dynamic-field.interface';
import { FormControl, FormGroup, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { Button, Input } from '@rose-app/ui';
import { SelectInput } from './components/select-input/select-input';
import { FileUpload } from './components/file-upload/file-upload';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-dynamic-form',
  imports: [ReactiveFormsModule ,Input, SelectInput, FileUpload, Button, TranslatePipe],
  templateUrl: './dynamic-form.html',
  styleUrl: './dynamic-form.css'
})
export class DynamicForm {
  // Form configuration
  fields = input.required<DynamicField[]>();
  buttonLabel = input.required<string>()

  // Form submission
  formSubmit = output<Record<string, any>>();
  submitted = signal(false);
  
  // Build FormGroup dynamically
  form = computed(() => {
    const controls: Record<string, FormControl> = {};

    for (const field of this.fields()) {
      controls[field.name] = new FormControl(
        {
          value: field.defaultValue ?? null,
          disabled: field.disabled ?? false,
        },
        this.getValidators(field.validators)
      );
    }

    return new FormGroup(controls);
  });

  constructor() {
    // Keeps computed fields in sync with the values they depend on
    effect((onCleanup) => {
      const form = this.form();
      const computedFields = this.fields().filter((field) => field.compute);
      if (!computedFields.length) return;

      const update = () => {
        const values = form.getRawValue();
        for (const field of computedFields) {
          // emitEvent: false, so setting it doesn't trigger another update
          form.controls[field.name].setValue(field.compute!(values), { emitEvent: false });
        }
      };

      update();
      const subscription = form.valueChanges.subscribe(update);
      onCleanup(() => subscription.unsubscribe());
    });
  }

  // Get validators for each field
  private getValidators(
    config?: DynamicField['validators']
  ): ValidatorFn[] {
    if (!config) return [];

    const validators: ValidatorFn[] = [];

    if (config.required) {
      validators.push(Validators.required);
    }

    if (config.min !== undefined) {
      validators.push(Validators.min(config.min));
    }

    if (config.max !== undefined) {
      validators.push(Validators.max(config.max));
    }

    if (config.minLength !== undefined) {
      validators.push(Validators.minLength(config.minLength));
    }

    if (config.maxLength !== undefined) {
      validators.push(Validators.maxLength(config.maxLength));
    }

    if (config.pattern) {
      validators.push(Validators.pattern(config.pattern));
    }

    if (config.custom?.length) {
      validators.push(...config.custom);
    }

    return validators;
  }

  // Get a specific control
  getControl(name: string): FormControl {
    return this.form().controls[name];
  }

  // Submit form
  onSubmit(): void {
  const currentForm = this.form();

  this.submitted.set(true);
  currentForm.markAllAsTouched();

  if (currentForm.invalid) {
    return;
  }

  this.formSubmit.emit(currentForm.getRawValue());
}

  // To Custom Layout Design
  getSpanClass(span: number = 12): string {
  const classes: Record<number, string> = {
    1: 'md:col-span-1',
    2: 'md:col-span-2',
    3: 'md:col-span-3',
    4: 'md:col-span-4',
    6: 'md:col-span-6',
    12: 'md:col-span-12',
  };

  return classes[span] ?? classes[12];
}
}
