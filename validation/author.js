import Joi from 'joi';

export const authorValidation = Joi.object({
    name: Joi.string().min(2).max(55).required(),
    birth_year: Joi.number().positive().required(),
    country: Joi.string().min(2).max(55).required()
});

export const patchAuthorValidation = Joi.object({
  name: Joi.string(),
  birth_year: Joi.number(),
  country: Joi.string(),
}).min(1);

