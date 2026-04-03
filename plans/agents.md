# Project Code Style and Patterns

This document defines the architectural patterns and coding standards for the project. Both Humans and AI Agents MUST follow these rules to maintain a consistent and maintainable codebase.

## Feature-Based Folder Structure

Our project follows a strict feature-based architecture. All logic related to a specific domain (e.g., Campaign, User, Notification) is encapsulated within its own folder in `features/`.

### Directory Layout
Each feature (e.g., `features/campaign/`) should follow this structure. To prevent files from becoming too large, key files (API, Domain, DTO, Helpers, Schema) can be either a single file (e.g., `api.ts`) or a folder with an `index.ts` (e.g., `api/index.ts`).

```text
features/[feature-name]/
├── api/ or api.ts       # API fetching logic (hooks, services)
├── components/          # Shared components used ONLY within this feature
├── [sub-feature]/       # Optional: Sub-features (e.g., /create, /update)
│   └── components/      # Components specific ONLY to this sub-feature
├── domain/ or domain.ts # Domain types, validations, and error creators
├── dto/ or dto.ts       # Data Transfer Objects / Transformers
├── helpers/ or helpers.ts # Feature-specific utility functions
└── schema/ or schema.ts # Zod schemas for entity validation
```

## Core Rules

#### 1. Component Scope
- **Feature Components**: Components in `features/[feature-name]/components/` are private to that feature. They MUST NOT be imported by other features or global components.
- **Sub-feature Components**: Components in `features/[feature-name]/[sub-feature]/components/` are private to that sub-feature.
- **Global Components**: Only components in the root `components/` directory are truly global.

#### 2. The Domain & Schema Split
- **Schema (`schema/` or `schema.ts`)**: Defines the data structure using Zod v3. It is the source of truth for entity structure and basic validation.
- **Domain (`domain/` or `domain.ts`)**: Contains domain-specific types, complex business validations (e.g., cross-field logic), and domain error creators.
- **Rule**: Domain logic MUST import types from Schema using `import type`. It should NOT import the Zod schema object itself for parsing. The Domain layer focuses on business rules that are logic-heavy, while Schema focuses on structural validation.

#### 3. Data Transformation (DTO)
- **DTO (`dto/` or `dto.ts`)**: Responsible for transforming API results into a format compatible with the client-side application. This layer ensures that backend changes (like field name changes) only require updates in the DTO, protecting the rest of the feature.

#### 4. API Separation
- **API (`api/` or `api.ts`)**: All network requests and data fetching hooks (e.g., TanStack Query) must be abstracted here. Components should interact with data via these abstractions.

## API Layer Structure

To maximize reusability and maintainability, follow this specific pattern for every API endpoint:

#### 1. Input DTO (if necessary)
- Location: `dto/` folder or `dto.ts`.
- Purpose: Transform frontend form data or application state into the format required by the server API (e.g., converting camelCase to snake_case, or flattening objects).

#### 2. The API Implementation
Each endpoint implementation should consist of four distinct parts:

1.  **Argument Type (`T[ApiNs]Arg`)**: Define a single type for all arguments (e.g., `type TCreateCampaignArg = { page: number, limit: number }` or `TCampaignListArg = {...}`, `TCampaignCreateArg = {...}`).
2.  **Vanilla JS Function**: A standard async function (e.g., `queryCampaigns` or `mutateCampaignCreate`) that takes the Argument Type as its **only** parameter.
    - *Benefit*: This allows the core logic to be used outside of React (e.g., in middleware, serverside, loader or scripts).
3.  **Query Options (`[ApiNs]Opts`)**: A `queryOptions` object (from TanStack Query) that encapsulates the `queryKey` and the `queryFn` (calling the vanilla function).
    - *Benefit*: Unlocks easy usage with `useQuery`, `useSuspenseQuery`, `useInfiniteQuery`, and `prefetchQuery` without duplicating keys or logic.
4.  **Slim Hook**: A thin wrapper using TanStack Query hooks.
    - *Benefit*: can add some constraints while consuming if needed
    - *Example*: `export const useCampaignList = (args: TCampaignListArg) => useQuery(campaignListOpts(args));`

## Component & Form Patterns

#### 1. Form Management (react-hook-form)
- **Simple Forms**: Create the form using `useForm` and prop-drill to children (maximum **one level deep**).
- **Complex Forms**: (e.g., Campaign Creation) Use a **Context + Custom Hook** pattern.
    - Create a `[Feature]Context` and a corresponding `use[Feature]Ctx` hook.
    - The context should provide the `form` object and any derived values.
- **Derived Values**:
    - **Prefer Consumer Hook**: Try to derive values directly in the `use[Feature]Ctx` hook to keep the Provider clean.
    - **Provider Derivation**: Only derive values in the Parent/Provider if they have complex dependencies or require access to data only available at the top level.

#### 2. Validation Logic Placement
- **Structural Validation**: Use Zod schemas from the `schema/` directory for basic field types and requirements.
- **Business Logic & Errors**: Use the `domain/` directory for complex Zod refiners (cross-field validation) and for creating specific domain error messages. Components should consume these centralized rules.

#### 3. Submission & Mutations
- **State**: The context should provide `isSubmitting` (derived from the mutation state) to all consumer components.
- **Implementation**: Use a combination of a fetch function (in `api/`) and `useMutation` from TanStack Query.
- **Cache Invalidation**: Every mutation MUST invalidate its corresponding queries.
    - *Example*: A `createCampaign` mutation must call `queryClient.invalidateQueries({ queryKey: ['campaigns'] })` upon success.

---

## Rules for AI Agents

1. **Context Awareness**: Before proposing a change, analyze the `features/` directory to understand existing patterns.
2. **Strict Encapsulation**: Never suggest importing a feature-specific component into another feature. If a component is needed in multiple features, propose moving it to `components/`.
3. **Consistency**: When creating a new feature, replicate the standard folder structure: `api`, `components`, `domain`, `dto`, `helpers`, `schema`. Use folders (e.g., `api/index.ts`) if you anticipate the logic will grow large.
4. **Validation Placement**: Put Zod schemas in `schema` and complex business validation logic in `domain`.
5. **API Pattern**: Always use the 4-part API pattern: Arg Type, Vanilla Function, Query Options, and Slim Hook. This ensures compatibility with Suspense and non-React environments.
6. **Form Patterns**: For complex features, always propose a Context + Custom Hook (`use[Feature]Ctx`) pattern for form management.
7. **Mutation Safety**: When implementing mutations, always include logic to invalidate relevant query keys in the `onSuccess` handler.
8. **Type Safety**: Favor `import type` when only types are needed to keep the dependency graph clean.

## Rules for Humans

1. **Feature First**: When adding a new capability, always start by creating or extending a feature folder.
2. **Review Boundaries**: During PR reviews, ensure no feature-private components are leaking out of their directories.
3. **Transformation**: Don't skip the DTO layer. It might seem like extra work for simple objects, but it protects the UI from breaking backend changes.
4. **API Reusability**: Do not write logic inside `useQuery`. Always extract it to a vanilla function and use `queryOptions`. This allows us to use Suspense or Infinite queries later with zero effort.
5. **Form Architecture**: Avoid prop-drilling forms more than one level deep. Use the Context + Hook pattern for anything beyond a simple login or contact form.
6. **Cache Management**: Always think about which queries need to be refreshed after a mutation (creation, update, or deletion).
7. **Naming**: Use clear, descriptive names for sub-features that represent actions or distinct parts of the feature (e.g., `create`, `analytics`, `list`).

---

## Suggested Improvements (Future Considerations)
- **Barrel Exports**: Use `index.ts` in feature roots sparingly to export only what is necessary for the rest of the app to see (the "public API" of the feature).