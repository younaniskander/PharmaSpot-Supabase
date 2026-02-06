# Frontend Integration Guide – JWT Authentication & Supabase Migration

## Overview

The backend has been updated to require JWT authentication for all mutating operations (POST, PUT, DELETE). The frontend needs to be updated to:
1. Send JWT tokens in API requests
2. Handle field name changes from NeDB to Supabase
3. Process errors related to authentication/authorization

## What Changed

### Backend Changes
- **JWT Required**: All POST, PUT, DELETE operations now require a valid JWT token via `Authorization: Bearer <token>` header
- **Field Names**: Routes now use Supabase field names:
  - `_id` → `id`
  - Nested `settings.` → flat `app_name`, `store_name`, etc.
  - `customer` → `customer_id` (in transactions)
- **New Routes Available**: `/api/categories`, `/api/customers`, `/api/transactions`, `/api/settings`

### Frontend Changes Already Applied
✅ **apiHelper.js** – New module providing:
- `setupAjaxAuth()` – Automatically adds token to all requests
- Field mapping functions (`mapFieldNames`, `reverseMapFieldNames`)
- API wrapper functions (`apiGet`, `apiPost`, `apiPut`, `apiDelete`)

✅ **pos.js** – Updated to:
- Import apiHelper module
- Call `setupAjaxAuth()` on startup
- Handle new settings structure from Supabase
- Updated category load/save/delete with token headers

## Remaining Frontend Updates Required

### 1. **Update Transaction Operations** (Priority: HIGH)
Update the transaction save/load/delete functions to:
- Include auth headers when creating/updating/deleting transactions
- Map field names properly (e.g., `customer` → `customer_id`)
- Handle the JSONB items array format

**Files to Update**: `assets/js/pos.js` (transaction-related functions)

**Example Changes**:
```javascript
// Before:
$.ajax({
  type: "POST",
  url: api + "transactions/new",
  data: $(this).serialize(),
  ...
});

// After:
$.ajax({
  type: "POST",
  url: api + "transactions/new",
  data: JSON.stringify(mapFieldNames(transactionData, "transaction")),
  contentType: "application/json; charset=utf-8",
  processData: false,
  cache: false,
  headers: {
    "Authorization": `Bearer ${getAuthToken()}`,
  },
  ...
});
```

### 2. **Update Customer Operations** (Priority: HIGH)
Update customer-related CRUD operations:
- Add auth headers to POST/PUT/DELETE customer operations
- Handle field name mappings

**Files to Update**: `assets/js/pos.js` (customer form submissions and deletions)

### 3. **Update Settings Operations** (Priority: HIGH)
The settings form is already mostly updated, but ensure:
- Form submission includes auth header
- Field names are mapped correctly when sending to backend

**Verification**: The settings form at line ~1772 uses `ajaxSubmit()` which should be updated to include auth headers

### 4. **Update Hold/Customer Orders Loading** (Priority: MEDIUM)
Ensure loading functions for:
- `GET /api/transactions/on-hold`
- `GET /api/transactions/customer-orders`
- `GET /api/transactions/by-date`

handle the new field names returned by Supabase.

### 5. **Add Customer Management UI** (Priority: MEDIUM – if it doesn't exist)
Create UI for managing customers if needed:
- Add customer form modal
- Add customer list table
- Add customer edit/delete functions

Similar to category management pattern.

### 6. **Update Product Deletions** (Priority: LOW)
Product delete already has headers, but verify it sends the correct token format.

### 7. **Error Handling Improvements** (Priority: MEDIUM)
Add consistent error handling for:
- 401 Unauthorized (token expired/invalid) – trigger re-authentication
- 403 Forbidden (insufficient permissions) – show permission error
- 400 Bad Request (validation errors) – show validation messages

## Recommended Implementation Order

1. **Setup** (Done)
   - ✅ Create `apiHelper.js` with JWT management
   - ✅ Import and call `setupAjaxAuth()` in pos.js
   - ✅ Update settings parsing

2. **Critical Paths** (In Progress)
   - ⏳ Update transaction operations
   - ⏳ Update customer operations
   - ⏳ Verify settings operations

3. **Supporting Features**
   - ⏳ Update hold/customer orders loading
   - ⏳ Add customer management UI if needed

4. **Polish**
   - ⏳ Improve error messages
   - ⏳ Add loading indicators
   - ⏳ Test all happy and error paths

## Testing Checklist

### Authentication Tests
- [ ] User can log in and JWT token is stored
- [ ] Subsequent API calls include the token
- [ ] Expired/invalid token shows auth error
- [ ] User can re-authenticate after session expires

### Data Operations Tests
- [ ] Create category successfully
- [ ] Update category successfully
- [ ] Delete category successfully
- [ ] Create customer successfully
- [ ] Update customer successfully
- [ ] Delete customer successfully
- [ ] Create transaction successfully
- [ ] Update transaction successfully
- [ ] Delete transaction successfully
- [ ] Update settings successfully
- [ ] Load on-hold transactions
- [ ] Load customer orders

### Permission Tests
- [ ] User without perm_categories cannot create categories
- [ ] User without perm_transactions cannot create transactions
- [ ] User without perm_settings cannot update settings

### Error Handling Tests
- [ ] 401 error shows auth expired message
- [ ] 403 error shows permission denied message
- [ ] 400 error shows validation error
- [ ] 500 error shows server error message

## Key API Functions to Update

### Transaction Operations
```javascript
// In pos.js, find and update:

// Transaction form submission (saveTransaction)
// – Add auth headers and field mapping

// Delete transaction (deleteOrder)
// – Add headers: { "Authorization": `Bearer ${getAuthToken()}` }

// Load transactions by date (loadTransactionsByDate)
// – Handle new field names in responses

// Load hold orders (loadHoldOrders)
// – Handle new field names, map customer_id back to customer

// Load customer orders (loadCustomerOrders)
// – Handle new field names, map customer_id back to customer
```

### Customer Operations
```javascript
// In pos.js, find and update:

// Customer form submission (saveCustomer)
// – Add auth headers, JSON serialization, field mapping

// Delete customer (deleteCustomer)
// – Add headers, error handling

// Load customers (loadCustomers) – Already updated
// – Verify field mappings work correctly
```

### Settings Operations
```javascript
// In pos.js, find and update:

// Settings form submission (saveSettings)
// – Verify ajaxSubmit includes auth headers
// – Verify field names are mapped correctly
```

## Common Patterns

### Adding Auth to Form Submission
```javascript
$("#myForm").submit(function (e) {
  e.preventDefault();
  const formData = $(this).serializeObject();
  
  $.ajax({
    type: "POST",
    url: api + "endpoint",
    data: JSON.stringify(mapFieldNames(formData, "context")),
    contentType: "application/json; charset=utf-8",
    processData: false,
    cache: false,
    headers: {
      "Authorization": `Bearer ${getAuthToken()}`,
    },
    success: function (result) {
      // Handle success
    },
    error: function (xhr) {
      if (xhr.status === 401) {
        notiflix.Report.warning("Unauthorized", "Session expired. Please log in again.", "Ok");
      } else {
        notiflix.Report.error("Error", xhr.responseJSON?.message || "Operation failed", "Ok");
      }
    },
  });
});
```

### Adding Auth to Delete Operation
```javascript
$.fn.deleteItem = function (id) {
  notiflix.Confirm.show(
    "Confirm",
    "Are you sure?",
    "Yes",
    "No",
    () => {
      $.ajax({
        url: api + "endpoint/" + id,
        type: "DELETE",
        headers: {
          "Authorization": `Bearer ${getAuthToken()}`,
        },
        success: function (result) {
          loadData();
          notiflix.Report.success("Done!", "Item deleted", "Ok");
        },
        error: function (xhr) {
          notiflix.Report.error("Error", "Failed to delete", "Ok");
        },
      });
    },
  );
};
```

## Alternative: Use Helper Functions

Instead of manually adding headers, you can use the helper functions from `apiHelper.js`:

```javascript
// Instead of $.ajax with headers:
$.ajax({
  type: "POST",
  url: api + "categories/category",
  data: JSON.stringify(data),
  headers: { "Authorization": `Bearer ${getAuthToken()}` },
  ...
});

// Use:
apiPost(api + "categories/category", data, successCallback, errorCallback);
```

## Field Name Reference

### Categories
| Old | New | Notes |
|---|---|---|
| `_id` | `id` | Auto-generated |
| `name` | `name` | Unchanged |

### Customers
| Old | New | Notes |
|---|---|---|
| `_id` | `id` | Auto-generated |
| `name` | `name` | Unchanged |
| `phone` | `phone` | Unchanged |
| `address` | `address` | Unchanged |
| `email` | `email` | Unchanged |

### Transactions
| Old | New | Notes |
|---|---|---|
| `_id` | `id` | Auto-generated |
| `customer` | `customer_id` | FK to customers |
| `user_id` | `user_id` | FK to users |
| `total` | `total` | Decimal |
| `paid` | `paid` | Decimal |
| `change` | `change` | Decimal |
| `status` | `status` | 0=pending, 1=completed |
| `ref_number` | `ref_number` | String |
| `items` | `items` | JSONB array |
| `date` | `date` | Timestamp |

### Settings
| Old | New | Notes |
|---|---|---|
| `settings.app` | `app_name` | String |
| `settings.store` | `store_name` | String |
| `settings.address_one` | `address_one` | String |
| `settings.address_two` | `address_two` | String |
| `settings.contact` | `contact` | String |
| `settings.tax` | `tax` | String |
| `settings.symbol` | `symbol` | Currency symbol |
| `settings.percentage` | `percentage` | Tax % |
| `settings.charge_tax` | `charge_tax` | Boolean |
| `settings.footer` | `footer` | String |
| `settings.img` | `logo_url` | String (filename) |

## Deployment Steps

1. **Deploy backend changes** (PR #1 on feature/security-hardening)
   - ✅ JWT enforcement
   - ✅ Supabase service key setup
   - ✅ NeDB-to-Supabase migration

2. **Complete frontend updates** (this guide)
   - Update transaction operations
   - Update customer operations
   - Update error handling

3. **Test thoroughly**
   - Run through all test checklists
   - Verify all CRUD operations
   - Test with expired/invalid tokens

4. **Merge to main**
   - `feature/security-hardening` → `main`

5. **Update deployment documentation**
   - Add env vars: `JWT_SECRET`, `SUPABASE_SERVICE_KEY`
   - Document token flow
   - Add troubleshooting guide

## Support & Troubleshooting

### Issue: "401 Unauthorized" on all requests after login
**Cause**: Token not being sent correctly
**Solution**: Verify `setupAjaxAuth()` is called in $(function()), check token is stored in `storage.get("user").token`

### Issue: Settings not loading correctly
**Cause**: Field name mismatch
**Solution**: Check settings are using `reverseMapFieldNames()` to convert flat structure back to nested

### Issue: Transaction items not saving
**Cause**: JSONB format issue
**Solution**: Ensure items array is properly serialized as JSON

### Issue: "403 Forbidden" on specific operations
**Cause**: User lacks required permission
**Solution**: Check user permissions from login response, UI should hide restricted operations

## Questions or Issues?

Refer to [MIGRATION_NOTES.md](MIGRATION_NOTES.md) for backend migration details.
