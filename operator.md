# Operator Memory - Project Context

## Project: Banking Application
**Status**: Test planning phase - Phase 1-2 setup concurrent with backend/frontend setup

### Current State
- Fresh project with package.json only
- Test planning artifacts created: `test-planning.md`
- No source code implemented yet
- No database/schema defined

### Test Planning Status
- Test file structure: ✅ Created
- Sample test organizations: ✅ Created  
- Vitest configuration: ✅ Created
- Supertest patterns: ✅ Created
- Factory fixtures: ✅ Created
- Coverage targets per phase: ✅ Created

### Next Steps (Per Plan)
1. Initialize vitest and prisma dependencies
2. Set up prisma schema and migrations
3. Begin Phase 1: Auth service implementation with TDD
4. Write failing tests first (Red), then implement (Green)
5. Maintain 80%+ coverage throughout

### Key Conventions Established
- AAA pattern in all tests
- Descriptive test naming (`should behavior when condition`)
- Co-located test files (`*.test.ts` beside source)
- 80%+ line coverage minimum
- Supertest for integration tests
- Factory patterns for test data

### Partition Information
- Project Private: Active test planning and implementation
- No cross-project dependencies currently