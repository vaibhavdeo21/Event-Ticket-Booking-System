"""Custom exception handling for consistent API error responses."""

from rest_framework.views import exception_handler


def custom_exception_handler(exc, context):
    """Wrap DRF exceptions to ensure consistent error payload structure."""
    response = exception_handler(exc, context)
    if response is None:
        return None

    data = response.data
    if isinstance(data, dict):
        if "detail" not in data:
            # Flatten first error message for convenient client consumption while keeping field errors
            first_error = None
            for key, value in data.items():
                if isinstance(value, list) and value:
                    first_error = f"{key}: {value[0]}" if key != "non_field_errors" else str(value[0])
                    break
                elif isinstance(value, str):
                    first_error = f"{key}: {value}"
                    break
            response.data = {
                "detail": first_error or "Validation failed.",
                "errors": data,
            }
        else:
            response.data = {
                "detail": str(data["detail"]),
                "errors": data,
            }
    elif isinstance(data, list):
        response.data = {
            "detail": str(data[0]) if data else "Request failed.",
            "errors": {"non_field_errors": data},
        }

    return response
