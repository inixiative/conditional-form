import { check, isEqualValue } from '@inixiative/json-rules';
import { cloneDeep, pick } from 'es-toolkit';
import type { GeneratedFormSchema, FormSubmissionData, ModelGroup } from '../types';
import type { ValidationResult, ValidationError } from './types';
import { generateForm } from '../generateForm';

export const validateFormSubmission = <TResource extends string = string>(
  submission: FormSubmissionData,
  models: ModelGroup<any, TResource>[] = [],
  exemptFields?: string[],
  additionalContext?: any
): ValidationResult<FormSubmissionData> => {
  const original = cloneDeep(submission);
  const updated = cloneDeep(submission);
  const errors: ValidationError[] = [];
  
  // Track if any changes were made
  let changed = false;

  // Regenerate form with current models to get latest schema
  const schema = generateForm(models);

  // Build context for condition checking - combines submission data with model data
  const buildContext = () => {
    const context: Record<string, any> = {
      ...additionalContext,
      ...updated, // Current form values
    };
    
    // Inject full model objects for conditions to check against
    // Store under {key}Model to preserve original ID values for conditions
    for (const modelGroup of models) {
      const selectedId = updated[modelGroup.key];
      if (selectedId) {
        const selectedModel = modelGroup.records.find(record => record.id === selectedId);
        if (selectedModel) {
          context[`${modelGroup.key}Model`] = selectedModel;
        }
      }
    }
    
    return context;
  };

  // Get model keys for filtering
  const modelKeys = models.map(modelGroup => modelGroup.key);
  

  // Validate each field in the submission
  Object.entries(updated).forEach(([fieldKey, value]) => {
    // Skip model selector fields - they're handled separately
    if (modelKeys.includes(fieldKey)) return;
    
    // Skip exempt fields
    if (exemptFields?.includes(fieldKey)) return;


    // Check if field exists in schema
    const fields = schema.fields[fieldKey];
    
    // Remove fields that no longer exist in schema
    if (!fields || fields.length === 0) {
      delete updated[fieldKey];
      changed = true;
      return;
    }

    // Find which field definitions apply based on conditions
    const applicableFields = fields.filter(field => 
      check(field.conditions, buildContext()) === true
    );
    
    if (applicableFields.length === 0) {
      // No field definition applies with current conditions
      delete updated[fieldKey];
      changed = true;
      return;
    }
    
    if (applicableFields.length > 1) {
      // Multiple fields match - this is a configuration error
      errors.push({
        field: fieldKey,
        message: `Configuration error: Multiple field definitions match conditions for "${fieldKey}"`,
        value
      });
      return;
    }
    
    const field = applicableFields[0];

    // Validate field with options
    if (field.options) {
      const validOption = field.options.find(option => isEqualValue(option.value, value));
      
      if (!validOption) {
        // Get visible options based on conditions
        const visibleOptions = field.options.filter(opt => 
          check(opt.conditions, buildContext()) === true
        );
        
        if (!visibleOptions.length) {
          // No valid options - remove the field
          delete updated[fieldKey];
          changed = true;
        } else if (visibleOptions.length === 1) {
          // Auto-select single option
          updated[fieldKey] = visibleOptions[0].value;
          changed = true;
        } else {
          // Multiple options available but value is invalid - remove and report error
          delete updated[fieldKey];
          changed = true;
          errors.push({
            field: fieldKey,
            message: `Invalid value for field "${field.label}"`,
            value,
            expectedValue: visibleOptions.map(option => option.value)
          });
        }
      } else {
        // Check if selected option's conditions are still met
        if (check(validOption.conditions, buildContext()) !== true) {
          // Find alternative valid option
          const alternativeOption = field.options.find(opt => 
            check(opt.conditions, buildContext()) === true
          );
          
          if (alternativeOption) {
            updated[fieldKey] = alternativeOption.value;
            changed = true;
          } else {
            errors.push({
              field: fieldKey,
              message: `Selected option is no longer valid for field "${field.label}"`,
              value
            });
          }
        }
      }
    }
  });

  // Check for required fields that are missing
  Object.entries(schema.fields).forEach(([fieldKey, fields]) => {
    // Skip model selector fields
    if (modelKeys.includes(fieldKey)) return;
    
    // Skip exempt fields
    if (exemptFields?.includes(fieldKey)) return;

    if (!updated.hasOwnProperty(fieldKey)) {
      // Find which field definition applies
      const applicableFields = fields.filter(field => 
        check(field.conditions, buildContext()) === true
      );
      
      if (applicableFields.length !== 1) {
        // Either no field applies or multiple fields apply - skip
        return;
      }
      
      const field = applicableFields[0];

      // Check if field has a default value
      if (field.defaultValue !== undefined) {
        updated[fieldKey] = field.defaultValue;
        changed = true;
      } else if (field.options) {
        // Get visible options
        const visibleOptions = field.options.filter(opt => 
          check(opt.conditions, buildContext()) === true
        );

        if (visibleOptions.length === 1) {
          // Auto-select single option
          updated[fieldKey] = visibleOptions[0].value;
          changed = true;
        }
      }
    }
  });

  // Validate model selections
  models.forEach(modelGroup => {
    // Skip exempt fields
    if (exemptFields?.includes(modelGroup.key)) return;
    
    const selectedId = updated[modelGroup.key];
    
    if (!selectedId) {
      // Auto-select if single option or use first as default
      if (modelGroup.records.length === 1) {
        updated[modelGroup.key] = modelGroup.records[0].id;
        changed = true;
      } else if (modelGroup.records.length > 0) {
        updated[modelGroup.key] = modelGroup.records[0].id;
        changed = true;
      }
    } else {
      // Validate the selected ID exists
      const validRecord = modelGroup.records.find(record => record.id === selectedId);
      if (!validRecord) {
        errors.push({
          field: modelGroup.key,
          message: `Invalid selection for ${modelGroup.label}`,
          value: selectedId,
          expectedValue: modelGroup.records.map(record => record.id)
        });
      }
    }
  });

  // Check if any changes were made
  if (!changed) {
    changed = !isEqualValue(original, updated);
  }

  // Keep only model IDs and form fields - remove any full model objects
  const formFieldKeys = Object.keys(schema.fields);
  
  const allowedKeys = [...formFieldKeys, ...modelKeys, ...(exemptFields || [])];
  const cleanUpdated = pick(updated, allowedKeys);

  // Ensure model fields only contain IDs (in case objects got in somehow)
  for (const key of modelKeys) {
    const value = cleanUpdated[key];
    if (value && typeof value === 'object' && value.id) {
      cleanUpdated[key] = value.id;
    }
  }

  return {
    original,
    updated: cleanUpdated,
    changed,
    errors: errors.length > 0 ? errors : undefined
  };
};