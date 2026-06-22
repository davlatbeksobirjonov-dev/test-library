import Joi from "joi";

export const commentValidation = Joi.object({
  text: Joi.string().min(2).max(1000).required(),
  book_id: Joi.number().integer().required()
});

export const patchCommentValidation = Joi.object({
  text: Joi.string().min(2).max(1000)
});
