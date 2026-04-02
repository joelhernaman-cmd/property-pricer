# Firestore Index Notes

Composite indexes required by the implementation plan:

- `guesses`: `userId ASC, weekId ASC`
- `guesses`: `propertyId ASC, userId ASC`
- `guesses`: `weekId ASC, userId ASC`

These support the planned guess lookup and scoring queries without broadening the index surface beyond the plan.
