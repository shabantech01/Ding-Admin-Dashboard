# Frontend-Only Test Order Filtering --- Implementation Plan

## 1. Objective

Implement a temporary frontend-only filter with this behavior:

  -----------------------------------------------------------------------
  Dashboard / toggle                  Orders shown
  ----------------------------------- -----------------------------------
  Developer dashboard --- OFF         Production orders only

  Developer dashboard --- ON          Production + test orders

  Deployed production dashboard       Production orders only; no
                                      developer toggle
  -----------------------------------------------------------------------

This is a presentation filter only. It does not secure test data or
prevent the backend from returning it.

## 2. Identify test orders

### Preferred for the current phase: stable test restaurant/branch IDs

If the API does not yet return an `isTest` field, identify test orders
using the unique ID of each test restaurant or branch.

Confirm the actual property in your API response first. The examples
below use `branchId`; your API might use `restaurantId` or another name.

``` jsx
const TEST_RESTAURANT_IDS = new Set([
  "YOUR_TEST_RESTAURANT_OR_BRANCH_ID",
]);

const isTestOrder = (order) =>
  TEST_RESTAURANT_IDS.has(String(order.branchId));
```

Add every test restaurant/branch ID to this set. Avoid filtering by
`branchName`, customer name, or order amount because these values can
change or overlap with real data.

### Future improvement: explicit `isTest`

When the backend/database supports it, prefer:

``` jsx
const isTestOrder = (order) => order.isTest === true;
```

An explicit boolean is clearer and more reliable than inferring test
data from a branch ID.

## 3. Developer dashboard

Default the toggle to OFF so the dashboard initially displays production
orders only.

``` jsx
import { useMemo, useState } from "react";

const TEST_RESTAURANT_IDS = new Set([
  "YOUR_TEST_RESTAURANT_OR_BRANCH_ID",
]);

const isTestOrder = (order) =>
  TEST_RESTAURANT_IDS.has(String(order.branchId));

function DeveloperOrdersDashboard({ orders = [] }) {
  const [includeTestOrders, setIncludeTestOrders] = useState(false);

  const filteredOrders = useMemo(() => {
    if (includeTestOrders) return orders;
    return orders.filter((order) => !isTestOrder(order));
  }, [orders, includeTestOrders]);

  return (
    <>
      <label>
        <input
          type="checkbox"
          checked={includeTestOrders}
          onChange={(event) => setIncludeTestOrders(event.target.checked)}
        />
        Include test orders
      </label>

      <OrdersDashboardContent orders={filteredOrders} />
    </>
  );
}
```

`OrdersDashboardContent` represents your existing dashboard UI. Pass it
`filteredOrders`, never the unfiltered `orders` array.

If this is a React Native screen, use the existing Switch component and
its `onValueChange` callback. The filtering logic is unchanged.

## 4. Production dashboard

Do not render the developer toggle in the deployed production dashboard.
Always filter test orders before passing data to its components.

``` jsx
const productionOrders = useMemo(
  () => orders.filter((order) => !isTestOrder(order)),
  [orders]
);

return <OrdersDashboardContent orders={productionOrders} />;
```

Do not merely hide the toggle visually. The production dashboard should
not render the control, and its displayed data should always be
filtered.

## 5. Filter before calculating statistics

Every dashboard calculation must use the same filtered array. Filtering
only the order table while leaving cards and charts unchanged will
produce inconsistent reports.

``` jsx
const totalOrders = filteredOrders.length;

const deliveredOrders = filteredOrders.filter(
  (order) => order.status === "DELIVERED"
);

const cancelledOrders = filteredOrders.filter(
  (order) => order.status === "CANCELLED"
);

const placedOrders = filteredOrders.filter(
  (order) => order.status === "PLACED"
);

const pickedUpOrders = filteredOrders.filter(
  (order) => order.status === "PICKED_UP"
);

const totalDeliveredValue = deliveredOrders.reduce(
  (sum, order) => sum + Number(order.totalAmount ?? 0),
  0
);
```

Use `filteredOrders` consistently for:

-   Total order count and order tables
-   Status counts and charts
-   Customer-wise counts and totals
-   Branch/restaurant-wise reports
-   Rider-wise reports
-   Payment-status reports
-   Revenue and order-value summaries
-   Date-range reports
-   Frontend-generated exports

If calculations are spread across multiple components, pass the filtered
array down from a common parent or centralize the logic in a shared
helper/hook. Avoid maintaining separate filtering rules in different
components.

## 6. Optional shared helper

To keep the rule in one place, create a shared utility:

``` jsx
export const TEST_RESTAURANT_IDS = new Set([
  "YOUR_TEST_RESTAURANT_OR_BRANCH_ID",
]);

export const isTestOrder = (order) =>
  TEST_RESTAURANT_IDS.has(String(order.branchId));

export const filterOrders = (orders = [], includeTestOrders = false) => {
  if (includeTestOrders) return orders;
  return orders.filter((order) => !isTestOrder(order));
};
```

Developer dashboard:

``` jsx
const filteredOrders = useMemo(
  () => filterOrders(orders, includeTestOrders),
  [orders, includeTestOrders]
);
```

Production dashboard:

``` jsx
const productionOrders = useMemo(
  () => filterOrders(orders, false),
  [orders]
);
```

Put the helper and test IDs in your existing shared
utilities/configuration structure. Do not duplicate the IDs across
components.

## 7. Implementation checklist

### Before coding

-   [ ] Inspect an actual order API response.
-   [ ] Confirm the exact branch/restaurant ID property.
-   [ ] Identify the unique ID of every test restaurant/branch.
-   [ ] Confirm production orders cannot belong to those test IDs.
-   [ ] Find every dashboard component and calculation that consumes the
    orders array.

### Implementation

-   [ ] Add the shared test-order identification helper.
-   [ ] Add the developer-only toggle, default OFF.
-   [ ] Toggle OFF: production orders only.
-   [ ] Toggle ON: production and test orders.
-   [ ] Do not render the toggle in the deployed production dashboard.
-   [ ] Filter before calculating cards, charts, tables, groupings, and
    frontend exports.
-   [ ] Ensure search, sorting, date filters, and pagination operate on
    the filtered array.

### Validation

-   [ ] Toggle OFF hides every test-restaurant order.
-   [ ] Toggle ON shows both test and production orders.
-   [ ] Total order count and status counts update consistently.
-   [ ] Customer, branch, rider, payment, and revenue reports use the
    same filtered dataset.
-   [ ] Search, date filters, sorting, and pagination still work.
-   [ ] Production dashboard never shows test orders or the developer
    toggle.
-   [ ] Missing or unexpected branch IDs are handled deliberately.

## 8. Edge cases and cautions

1.  **Use IDs, not names.** Restaurant names can be edited; stable IDs
    should not change.
2.  **Confirm the payload field.** Do not assume it is `branchId`;
    verify whether it is `branchId`, `restaurantId`, or something else.
3.  **Handle missing IDs deliberately.** With this allowlist approach,
    an order with a missing/unexpected ID will not match a test ID and
    may be treated as production. Validate such records and decide on a
    safe handling policy.
4.  **Do not mutate the original array.** Use `.filter()` to create a
    new array.
5.  **Keep one source of truth.** All dashboard views and metrics must
    use the same filtered dataset.
6.  **This is not access control.** Users can still inspect API
    responses or modify frontend state.

## 9. Future backend improvement

This frontend-only approach is temporary. It does not stop test orders
from being downloaded by the browser or prevent them from affecting
server-generated statistics.

In a later backend update:

-   Add an explicit `isTest` boolean to orders (or an equivalent trusted
    classification).
-   Set the flag on the server when an order is created for a test
    restaurant.
-   Never trust a client-submitted `isTest` value.
-   Apply filtering on the server before returning order lists,
    dashboard summaries, analytics, and exports.
-   Restrict the ability to include test data to authenticated developer
    roles.
-   Keep production dashboard responses production-only by default.

## 10. Definition of done

The implementation is complete when the developer toggle reliably
switches between production-only and combined data, every dashboard
metric and view follows that selection, and the deployed production
dashboard always displays production orders only.

**First implementation dependency:** confirm the actual
restaurant/branch ID property in the order API response and replace the
placeholder test ID(s).
