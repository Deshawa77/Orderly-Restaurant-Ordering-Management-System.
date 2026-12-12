import { buildAPP } from "./app.js";
import { env } from "./config/env.js";
import express from "express";

const app = buildAPP();

app.listen(env.PORT, () => {
  console.log(`Server running at http://localhost:${env.PORT}`);
});
