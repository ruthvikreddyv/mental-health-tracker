"""Single-page, local-first Mental Health Detector.

No user data is collected by Django: mood check-ins and journals stay
in the visitor's browser. Older cloud records remain untouched.
"""
from secrets import token_urlsafe

from django.http import JsonResponse, HttpResponseNotAllowed
from django.shortcuts import redirect, render
from django.views.decorators.http import require_GET


@require_GET
def home(request):
    nonce = token_urlsafe(24)
    response = render(request, 'detector/home.html', {'script_nonce': nonce})
    response['Content-Security-Policy'] = (
        "default-src 'none'; "
        f"script-src 'self' 'nonce-{nonce}'; "
        "style-src 'self' 'unsafe-inline'; img-src 'self' data:; "
        "font-src 'self'; connect-src 'self'; base-uri 'none'; "
        "object-src 'none'; frame-ancestors 'none'; form-action 'self'"
    )
    response['Cache-Control'] = 'private, no-store'
    response['Referrer-Policy'] = 'no-referrer'
    return response


@require_GET
def old_link(request):
    """Preserve bookmarked URLs without displaying the previous login flow."""
    target = '/'
    view = request.GET.get('view')
    if view in {'checkin', 'journal', 'insights', 'overview', 'support', 'settings'}:
        target += '?view=' + view
    return redirect(target)


@require_GET
def health(request):
    return JsonResponse({'status': 'ok', 'app': 'Mental Health Detector', 'mode': 'local-only'})
