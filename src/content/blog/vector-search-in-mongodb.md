---
title: "Vector Search in MongoDB: Best Practices for Real-Time Semantic Retrieval"
description: "Best practices for real-time semantic retrieval with MongoDB vector search."
date: 2025-07-02
tags: ["Vector Search", "MongoDB", "AI"]
medium: https://medium.com/@lklsquare/vector-search-in-mongodb-best-practices-for-real-time-semantic-retrieval-a8186c6df852
---

### 🔍 Why Vector Search?

Imagine building a movie app where users type:

> _“A thought-provoking sci-fi film about human survival on a lonely planet.”_

Traditional search engines might return something irrelevant, unless those exact words exist in the synopsis.

**Vector search**, on the other hand, understands the meaning behind the query and surfaces semantically similar results like:

-   _The Martian_
-   _Interstellar_
-   _Moon_

MongoDB Atlas now supports vector search — so let’s explore the **best practices** to make it fast, accurate, and scalable.

### 🔁 ANN vs 🧪 ENN: Which Should You Use?

### 🔁 Approximate Nearest Neighbor (ANN)

-   ✅ Best for large datasets and real-time applications
-   ⚡ Faster and more scalable
-   🧠 Uses HNSW indexing under the hood
-   🎯 Great balance of speed and quality
-   ✔ Default in MongoDB (no extra config needed)

### 🧪 Exact Nearest Neighbor (ENN)

-   ✅ Guaranteed perfect recall
-   🐢 Slower and memory-heavy
-   🧪 Useful for small datasets, validation, or debugging
-   ❗ Use exact: true to enable it explicitly

### 🧠 Similarity Metrics: Choose the Right One

### 🧭 Cosine Similarity

-   Measures angle between vectors (not magnitude)
-   ✅ Perfect for text embeddings (OpenAI, BERT, Cohere)
-   🔍 Focuses on meaning, not scale
-   📌 **Recommended for most NLP tasks**

### 📐 Dot Product

-   Considers both direction and length
-   ✅ Ideal for weighted embeddings or learned representations
-   ⚠️ May favor longer vectors if not normalized

### 📏 Euclidean Distance

-   Pure distance in space (like measuring with a ruler)
-   📸 Better for visual or geometric data
-   ❗ Sensitive to vector scaling

📘 Use this in your $vectorSearch:

```
similarity: "cosine" // or "dotProduct", "euclidean"
```

### 📦 Quantization: Make It Lighter and Faster

### 🔢 Scalar Quantization (int8)

-   ~4x smaller than float32
-   ✅ Good trade-off between accuracy and speed
-   ✅ Great for 100K–10M vectors
-   Easy to enable at index creation

### ⚫ Binary Quantization (int1)

-   ~24x smaller!
-   🏁 Ideal for ultra-large-scale datasets
-   ⚠️ Requires rescoring after search to ensure accuracy
-   Best used with massive vector stores

🛠 Enable it like this:

```
"quantization": "int8" // or "int1"
```

### 🎯 Tune Your Parameters: limit and numCandidates

### 📉 limit

-   Controls how many results are returned
-   e.g., limit: 5 means top 5 most relevant results

### 📊 numCandidates

-   Determines how many vectors are considered before scoring
-   Higher = better recall, slower speed
-   🔁 Rule of thumb: numCandidates ≈ 20 × limit

🛠 Example:

```
{
  limit: 5,
  numCandidates: 100
}
```

### ⚙️ Pre-Filtering vs Post-Filtering

### ✅ Pre-Filtering

-   Filters applied _before_ similarity scoring
-   🔥 Great for narrowing search space and improving performance
-   Works on fields like genre, tags, or date range

```
filter: {
  genre: "Sci-Fi",
  year: { $gte: 2010 }
}
```

### ⚠️ Post-Filtering

-   Filters applied _after_ the vector search
-   Use for computed, fuzzy, or complex fields
-   ⏳ Slower and less efficient — only use when necessary

### 🧮 Dimensionality: Keep It Reasonable

-   ✅ Common choices: 384, 512, or 768 dimensions
-   ❌ Avoid using 1000+ dims unless absolutely necessary
-   Use dimensionality reduction (PCA or UMAP) if embeddings are too large

### 🧊 Store Vectors as binData for Speed

MongoDB stores vectors using binary format for better speed and memory efficiency.

✅ Good:

```
"embedding": {
  "$binary": {
    "base64": "...",
    "subType": "00"
  }
}
```

Avoid using raw arrays like \[0.23, 0.48, ...\] in production—convert them.

### 🔬 Example: Movie Recommendation Search

```
db.movies.aggregate([
  {
    $vectorSearch: {
      index: "movieVecIdx",
      path: "embedding",
      queryVector: [/* user vector */],
      similarity: "cosine",
      filter: {
        genre: "Sci-Fi",
        year: { $gte: 2010 }
      },
      numCandidates: 100,
      limit: 5
    }
  },
  {
    $project: {
      title: 1,
      year: 1,
      genre: 1,
      similarityScore: { $meta: "vectorSearchScore" }
    }
  }
]);
```

### 📌 MongoDB Vector Search Best Practices Summary

-   ✅ Use **ANN** for real-time search, **ENN** only when needed
-   🧭 Choose the right **similarity metric**: use cosine for NLP
-   🔢 Enable **quantization** to reduce memory (use int8 or int1)
-   ⚙️ Apply **pre-filtering** for fast, scoped search
-   🔍 Tune numCandidates carefully for balance
-   🧊 Store embeddings in **binData format** for performance
-   🧠 Keep embedding **dimensions reasonable** (384–768)

### 🎬 Final Thoughts

MongoDB Atlas’s native vector search brings scalable, semantic search to your favorite NoSQL platform. But to truly get the most out of it, apply these best practices:

-   Choose the right similarity logic
-   Compress and tune wisely
-   Filter smartly
-   And remember: fast vector search isn’t just about speed — it’s about _relevance_.

Whether you’re building AI-powered movie search, product discovery, or knowledge assistants — you’re now equipped to make it intelligent, efficient, and production-ready.
