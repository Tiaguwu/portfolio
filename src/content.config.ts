import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const proyectos = defineCollection({
    loader: glob({ base: "./src/content/proyectos", pattern: "**/*.md" }),
    schema: z.object({
        titulo: z.string(),
        resumen: z.string(),
        rol: z.string(),
        stack: z.array(z.string()),
        estado: z.string(),
        demo: z.string().optional(),
        repo: z.string().optional(),
        contexto: z.string(),
        destacado: z.boolean(),
        orden: z.number(),
    }),
});

export const collections = { proyectos };