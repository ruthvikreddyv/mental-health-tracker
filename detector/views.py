"""Single-page, local-first Mental Health Detector.

No user data is collected by Django: mood check-ins and journals stay
in the visitor's browser. Older cloud records remain untouched.
"""
from django.http import JsonResponse, HttpResponseNotAllowed
from django.shortcuts import redirect, render
from django.views.decorators.http import require_GET


@require_GET
def home(request):
    return render(request, 'detector/home.html')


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
