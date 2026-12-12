import express from "express";
import { Router } from "express";
import { signup, login } from "./auth.controller.js";

export const auth = Router();
auth.use(express.json());
auth.use(express.urlencoded({ extended: true }));

auth.post("/signup", signup);

auth.post("/login", login);
