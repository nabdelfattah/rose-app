import { Component, signal } from '@angular/core';
import { DynamicField } from '../../shared/components/dynamic-form/model/dynamic-field.interface';
import { DynamicForm } from '../../shared/components/dynamic-form/dynamic-form';

@Component({
  selector: 'app-products',
  imports: [DynamicForm],
  templateUrl: './products.html',
  styleUrl: './products.css'
})
export class Products {

  // **************Test***************
  formFields = signal<DynamicField[]>([
    {
      name:'title',
      label:'dashboard.form.products.title',
      id:'title',
      type:'text',
      placeholder:'dashboard.form.products.enter-title',
      validators:{
        required: true,
      },
      span: 12,
    },
    {
      name: 'description',
      type: 'textarea',
      label: 'dashboard.form.products.description',
      id:'description',
      placeholder: 'dashboard.form.products.enter-description',
      rows: 4,
      validators:{
        required:true
      }
    },
    {
      name: 'price',
      type: 'number',
      label: 'dashboard.form.products.price',
      id:'price',
      placeholder: 'Example: 5000',
      validators: {
        required: true,
        min: 0,
      },
      span: 4,
    },
    {
      name: 'discount',
      type: 'number',
      label: 'dashboard.form.products.discount',
      id:'discount',
      placeholder: 'Example: 5',
      validators: {
        min: 0,
      },
      span: 4,
    },
    {
      name: 'priceAfterDiscount',
      type: 'number',
      label: 'dashboard.form.products.price-after-discount',
      id:'priceAfterDiscount',
      placeholder: 'Example: 5',
      readonly:true,
      span: 4,
    },
    {
      name: 'stock',
      type: 'number',
      label: 'dashboard.form.products.quantity',
      id:'stock',
      validators: {
        required: true,
      },
      span: 12,
    },
    {
      name:'imageCover',
      label:'dashboard.form.products.product-cover',
      id:'imageCover',
      type:'file',
      validators:{
        required: true,
      },
      fileConfig:{
        multiple: false
      },
      helperText:'dashboard.form.products.helper-text',
      span: 6,
    },
    {
      name:'productGallery',
      label:'dashboard.form.products.product-gallery',
      id:'productGallery',
      type:'file',
      validators:{
        required: true,
      },
      fileConfig:{
        multiple: true
      },
      helperText:'dashboard.form.products.helper-text',
      span: 6,
    },
    {
      name:'category',
      label:'dashboard.form.products.category',
      id:'categories',
      placeholder:'dashboard.form.products.select-option',
      type:'select',
      validators:{
        required: true,
      },
      options:[
        {label: 'Rose', value:'rose'},
        {label:'Flowers', value:'flowers'},
        {label:'Boquet', value:'boquet'},
      ],
      span: 12,
    },
    {
      name:'occasion',
      label:'dashboard.form.products.occasion',
      id:'occasions',
      placeholder:'dashboard.form.products.select-option',
      type:'select',
      validators:{
        required: true,
      },
      options:[
        {label: 'Rose', value:'rose'},
        {label:'Flowers', value:'flowers'},
        {label:'Boquet', value:'boquet'},
      ],
      span: 12,
    },
  ]);

  submit(data: Record<string, any>){
    console.log(data);
  }
}
