import Joi from 'joi';


export const registerValidation = Joi.object({
    name: Joi.string().min(2).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(8).max(20).required()
});

export const loginValidation = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(8).max(20).required()
});



