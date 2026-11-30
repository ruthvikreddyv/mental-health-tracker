"""Compatibility-only context processor. The one-page app requires no accounts or cloud data."""

def storage_status(request):
    return {"storage_enabled": False, "cloud_enabled": False}
