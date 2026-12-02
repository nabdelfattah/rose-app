import { Component, input, signal } from '@angular/core';
import { DynamicFieldOption } from '../../model/dynamic-field.interface';
import { FormControl, Validators } from '@angular/forms';
import { LucideChevronDown, LucideChevronUp } from '@lucide/angular';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-select-input',
  imports: [LucideChevronUp, LucideChevronDown, TranslatePipe],
  templateUrl: './select-input.html',
  styleUrl: './select-input.css'
})
export class SelectInput {

  label = input.required<string>();
  id = input.required<string>();
  options = input.required<DynamicFieldOption[]>();
  control = input.required<FormControl>();
  placeholder = input<string>('');
  submitted = input(false);
  isOpen = signal(false);
  readonly Validators = Validators 

  toggleDropdown(){
    this.isOpen.update(v => !v)
  }

  selectOption(value: string | number): void {
    this.control().setValue(value);
    this.control().markAsTouched();
    this.isOpen.set(false);
  }

  getSelectedLabel(): string | number | null {
    const selectedOption = this.options().find(
      option => option.value === this.control().value
    );

    return selectedOption?.label ?? null;
  }
}
