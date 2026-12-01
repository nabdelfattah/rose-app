import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, Validators } from '@angular/forms';
import { SelectInput } from './select-input';
import { DynamicFieldOption } from '../../model/dynamic-field.interface';
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe('SelectInput', () => {
  let component: SelectInput;
  let fixture: ComponentFixture<SelectInput>;
  let control: FormControl;

  const options: DynamicFieldOption[] = [
    { label: 'Rose', value: 'rose' },
    { label: 'Flowers', value: 'flowers' },
    { label: 'Bouquet', value: 'bouquet' },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SelectInput],
    })
      .overrideComponent(SelectInput, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(SelectInput);
    component = fixture.componentInstance;

    control = new FormControl(null);

    fixture.componentRef.setInput('label', 'Category');
    fixture.componentRef.setInput('id', 'category');
    fixture.componentRef.setInput('options', options);
    fixture.componentRef.setInput('control', control);

    fixture.detectChanges();
  });

  describe('Component Creation', () => {
    it('should create', () => {
      expect(component).toBeTruthy();
    });

    it('should initialize isOpen as false', () => {
      expect(component.isOpen()).toBe(false);
    });

    it('should initialize placeholder as an empty string', () => {
      expect(component.placeholder()).toBe('');
    });

    it('should initialize submitted as false', () => {
      expect(component.submitted()).toBe(false);
    });

    it('should receive the provided options', () => {
      expect(component.options()).toEqual(options);
    });

    it('should receive the provided FormControl', () => {
      expect(component.control()).toBe(control);
    });
  });

  // Toggle Dropdown
  describe('toggleDropdown', () => {
    it('should open the dropdown', () => {
      component.toggleDropdown();

      expect(component.isOpen()).toBe(true);
    });

    it('should close the dropdown when it is open', () => {
      component.isOpen.set(true);

      component.toggleDropdown();

      expect(component.isOpen()).toBe(false);
    });

    it('should toggle the dropdown state correctly', () => {
      component.toggleDropdown();
      expect(component.isOpen()).toBe(true);

      component.toggleDropdown();
      expect(component.isOpen()).toBe(false);

      component.toggleDropdown();
      expect(component.isOpen()).toBe(true);
    });
  });

  // Select Option
  describe('selectOption', () => {
    it('should update the FormControl value', () => {
      component.selectOption('rose');

      expect(control.value).toBe('rose');
    });

    it('should mark the FormControl as touched', () => {
      component.selectOption('rose');

      expect(control.touched).toBe(true);
    });

    it('should close the dropdown after selecting an option', () => {
      component.isOpen.set(true);

      component.selectOption('rose');

      expect(component.isOpen()).toBe(false);
    });

    it('should select a string value', () => {
      component.selectOption('flowers');

      expect(control.value).toBe('flowers');
    });

    it('should select a numeric value', () => {
      component.selectOption(123);

      expect(control.value).toBe(123);
    });

    it('should select an option even if the dropdown is already closed', () => {
      component.isOpen.set(false);

      component.selectOption('bouquet');

      expect(control.value).toBe('bouquet');
      expect(component.isOpen()).toBe(false);
    });

    it('should update the selected value when selecting another option', () => {
      component.selectOption('rose');
      component.selectOption('flowers');

      expect(control.value).toBe('flowers');
    });
  });

  // Selected Label
  describe('getSelectedLabel', () => {
    it('should return the selected option label', () => {
      control.setValue('rose');

      expect(component.getSelectedLabel()).toBe('Rose');
    });

    it('should return the correct label for another option', () => {
      control.setValue('flowers');

      expect(component.getSelectedLabel()).toBe('Flowers');
    });

    it('should return null when no option is selected', () => {
      control.setValue(null);

      expect(component.getSelectedLabel()).toBeNull();
    });

    it('should return null when the selected value does not exist', () => {
      control.setValue('unknown');

      expect(component.getSelectedLabel()).toBeNull();
    });

    it('should support numeric option values', () => {
      fixture.componentRef.setInput('options', [
        { label: 'One', value: 1 },
        { label: 'Two', value: 2 },
      ]);

      control.setValue(2);

      expect(component.getSelectedLabel()).toBe('Two');
    });

    it('should return the first matching option label', () => {
      fixture.componentRef.setInput('options', [
        { label: 'First', value: 'same' },
        { label: 'Second', value: 'same' },
      ]);

      control.setValue('same');

      expect(component.getSelectedLabel()).toBe('First');
    });

    it('should return a numeric label when the option label is numeric', () => {
      fixture.componentRef.setInput('options', [
        { label: 100, value: 'price' },
      ]);

      control.setValue('price');

      expect(component.getSelectedLabel()).toBe(100);
    });
  });

  // Validations
  describe('Validators', () => {
    it('should expose Angular Validators', () => {
      expect(component.Validators).toBe(Validators);
    });

    it('should keep the FormControl validators after selecting an option', () => {
      const requiredControl = new FormControl(null, Validators.required);

      fixture.componentRef.setInput('control', requiredControl);
      fixture.detectChanges();

      expect(requiredControl.invalid).toBe(true);

      component.selectOption('rose');

      expect(requiredControl.valid).toBe(true);
    });
  });
});
