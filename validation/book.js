import Joi from 'joi';

export const bookValidation = Joi.object({
    title: Joi.string().min(2).max(255).required(),
    description: Joi.string().min(2).max(1000).required(),
    genre: Joi.string().min(2).max(200).required(),
    published_year: Joi.number().required(),
    author_id: Joi.number().required()
});

export const patchBookValidation = Joi.object({
    title: Joi.string().min(2).max(255),
    description: Joi.string().min(2).max(1000),
    genre: Joi.string().min(2).max(200),
    published_year: Joi.number(),
    author_id: Joi.number()
});



