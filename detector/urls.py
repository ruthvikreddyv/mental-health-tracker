from django.urls import path
from . import views

urlpatterns = [
    path('', views.home, name='home'),
    path('health/', views.health, name='health'),
    # Historical links redirect to the same single-page experience.
    path('demo/', views.old_link, name='demo'),
    path('signup/', views.old_link),
    path('accounts/login/', views.old_link),
    path('accounts/logout/', views.old_link),
    path('dashboard/', views.old_link),
    path('journal/', views.old_link),
    path('assessment/', views.old_link),
]
