import requests
import sys
from datetime import datetime
import json

class GParcAPITester:
    def __init__(self, base_url="https://vehicle-lifecycle-1.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.user = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_resources = []

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=10)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json()
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Response: {response.text[:200]}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_login(self, email, password):
        """Test login and get token"""
        success, response = self.run_test(
            f"Login ({email})",
            "POST",
            "auth/login",
            200,
            data={"email": email, "password": password}
        )
        if success and 'token' in response:
            self.token = response['token']
            self.user = response['user']
            print(f"   Logged in as: {self.user['nom']} ({self.user['role']})")
            return True
        return False

    def test_auth_me(self):
        """Test getting current user info"""
        success, response = self.run_test(
            "Get current user (/auth/me)",
            "GET",
            "auth/me",
            200
        )
        return success

    def test_dashboard_stats(self):
        """Test dashboard stats endpoint"""
        success, response = self.run_test(
            "Dashboard stats",
            "GET",
            "dashboard/stats",
            200
        )
        if success:
            required_fields = ['total_vehicules', 'vehicules_stockes', 'mouvements_actifs', 'alertes_actives', 'taux_occupation']
            for field in required_fields:
                if field not in response:
                    print(f"   Warning: Missing field {field} in dashboard stats")
        return success

    def test_list_vehicules(self):
        """Test listing vehicles"""
        success, response = self.run_test(
            "List vehicles",
            "GET",
            "vehicules",
            200
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} vehicles")
        return success

    def test_create_vehicule(self):
        """Test creating a vehicle"""
        test_data = {
            "vin": f"TEST{datetime.now().strftime('%H%M%S')}VIN123456",
            "plaque": f"TEST-{datetime.now().strftime('%H%M')}-XX",
            "marque": "Toyota",
            "modele": "Test Model",
            "couleur": "Rouge",
            "type_vehicule": "prive"
        }
        success, response = self.run_test(
            "Create vehicle",
            "POST",
            "vehicules",
            200,
            data=test_data
        )
        if success and 'id' in response:
            self.created_resources.append(('vehicule', response['id']))
            print(f"   Created vehicle ID: {response['id']}")
        return success

    def test_list_mouvements(self):
        """Test listing movements"""
        success, response = self.run_test(
            "List movements",
            "GET",
            "mouvements",
            200
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} movements")
        return success

    def test_list_documents(self):
        """Test listing documents"""
        success, response = self.run_test(
            "List documents",
            "GET",
            "documents",
            200
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} documents")
        return success

    def test_list_alertes(self):
        """Test listing alerts"""
        success, response = self.run_test(
            "List alerts",
            "GET",
            "alertes",
            200
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} alerts")
        return success

    def test_verify_alertes(self):
        """Test verifying alerts"""
        success, response = self.run_test(
            "Verify alerts",
            "POST",
            "alertes/verifier",
            200
        )
        if success:
            print(f"   Alert verification result: {response}")
        return success

    def test_list_zones(self):
        """Test listing zones"""
        success, response = self.run_test(
            "List zones",
            "GET",
            "zones",
            200
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} zones")
        return success

    def test_audit_logs_admin_only(self):
        """Test audit logs (admin only)"""
        if self.user and self.user['role'] == 'admin':
            success, response = self.run_test(
                "List audit logs (admin)",
                "GET",
                "audit-logs",
                200
            )
            if success and isinstance(response, list):
                print(f"   Found {len(response)} audit logs")
            return success
        else:
            # Test that non-admin gets 403
            success, response = self.run_test(
                "List audit logs (non-admin should fail)",
                "GET",
                "audit-logs",
                403
            )
            return success

    def test_users_admin_only(self):
        """Test users endpoint (admin only)"""
        if self.user and self.user['role'] == 'admin':
            success, response = self.run_test(
                "List users (admin)",
                "GET",
                "users",
                200
            )
            if success and isinstance(response, list):
                print(f"   Found {len(response)} users")
            return success
        else:
            # Test that non-admin gets 403
            success, response = self.run_test(
                "List users (non-admin should fail)",
                "GET",
                "users",
                403
            )
            return success

def main():
    print("🚀 Starting G-PARC ÉTAT API Testing")
    print("=" * 50)
    
    # Test credentials from the review request
    test_accounts = [
        ("admin@gparc.gov", "admin123", "admin"),
        ("diallo@gparc.gov", "inspect123", "inspecteur"),
        ("traore@gparc.gov", "agent123", "agent")
    ]
    
    all_results = []
    
    for email, password, expected_role in test_accounts:
        print(f"\n🔐 Testing with {expected_role} account: {email}")
        print("-" * 40)
        
        tester = GParcAPITester()
        
        # Login test
        if not tester.test_login(email, password):
            print(f"❌ Login failed for {email}, skipping other tests")
            all_results.append((expected_role, 0, 1))
            continue
        
        # Basic auth tests
        tester.test_auth_me()
        
        # Dashboard and data tests
        tester.test_dashboard_stats()
        tester.test_list_vehicules()
        tester.test_list_mouvements()
        tester.test_list_documents()
        tester.test_list_alertes()
        tester.test_list_zones()
        
        # Create operations (test with all roles)
        tester.test_create_vehicule()
        
        # Alert verification
        tester.test_verify_alertes()
        
        # Role-specific tests
        tester.test_audit_logs_admin_only()
        tester.test_users_admin_only()
        
        print(f"\n📊 {expected_role.upper()} Results: {tester.tests_passed}/{tester.tests_run} tests passed")
        all_results.append((expected_role, tester.tests_passed, tester.tests_run))
    
    # Summary
    print("\n" + "=" * 50)
    print("🏁 FINAL TEST SUMMARY")
    print("=" * 50)
    
    total_passed = sum(r[1] for r in all_results)
    total_run = sum(r[2] for r in all_results)
    
    for role, passed, run in all_results:
        percentage = (passed/run*100) if run > 0 else 0
        print(f"{role.upper():12}: {passed:2}/{run:2} tests passed ({percentage:.1f}%)")
    
    print(f"\nOVERALL: {total_passed}/{total_run} tests passed ({total_passed/total_run*100:.1f}%)")
    
    return 0 if total_passed == total_run else 1

if __name__ == "__main__":
    sys.exit(main())