import re

from django.test import SimpleTestCase
from django.urls import reverse


class SinglePageTests(SimpleTestCase):
    def test_home_is_only_interface(self):
        response = self.client.get(reverse('home'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'MoodNest')
        self.assertNotContains(response, 'class="privacy-chip"')
        self.assertContains(response, 'How are you feeling')
        self.assertContains(response, 'class="mood-button"', count=5)
        self.assertContains(response, 'id="tag-groups"')
        self.assertContains(response, 'id="days"')
        self.assertNotContains(response, 'Log in')
        self.assertNotContains(response, 'Sign up')

    def test_home_uses_fresh_nonces_for_inline_scripts(self):
        response = self.client.get(reverse('home'))
        policy = response['Content-Security-Policy']
        nonce = re.search(r"'nonce-([A-Za-z0-9_-]+)'", policy).group(1)
        self.assertContains(response, f'<script nonce="{nonce}">', count=3)
        self.assertNotIn(nonce, self.client.get(reverse('home'))['Content-Security-Policy'])
        self.assertIn("frame-ancestors 'none'", policy)

    def test_health(self):
        response = self.client.get(reverse('health'))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['mode'], 'local-only')

    def test_old_login_and_demo_redirect(self):
        for route in ('/signup/', '/accounts/login/', '/demo/'):
            self.assertRedirects(self.client.get(route), '/', fetch_redirect_response=False)
        self.assertRedirects(self.client.get('/demo/?view=checkin'), '/?view=checkin', fetch_redirect_response=False)

    def test_old_auth_posts_are_not_accepted(self):
        self.assertEqual(self.client.post('/accounts/login/', {'username':'x','password':'y'}).status_code,405)
        self.assertEqual(self.client.post('/signup/', {'username':'x'}).status_code,405)

    def test_cloud_routes_no_longer_exposed(self):
        self.assertEqual(self.client.get('/api/config/').status_code,404)
        self.assertEqual(self.client.get('/api/journals/').status_code,404)
