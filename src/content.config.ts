import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    // Set when the post first appeared on Medium: shown as a link and used as the canonical URL.
    medium: z.string().url().optional(),
    // Drafts render in `npm run dev` only and are left out of the build, the index and RSS.
    draft: z.boolean().default(false),
  }),
})

export const collections = { blog }
