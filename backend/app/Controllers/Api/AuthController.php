<?php

namespace App\Controllers\Api;

use App\Models\UserModel;
use CodeIgniter\HTTP\ResponseInterface;
use Firebase\JWT\JWT;

class AuthController extends BaseApiController
{
    public function login(): ResponseInterface
    {
        $data = $this->getJsonBody();

        $errors = $this->validatePayload($data, [
            'email'    => 'required|valid_email',
            'password' => 'required',
        ]);

        if ($errors !== null) {
            return $this->error('Validation failed.', 422, $errors);
        }

        $email    = strtolower(trim((string) $data['email']));
        $password = (string) $data['password'];

        $userModel = new UserModel();
        $user      = $userModel->findByEmail($email);

        if (! $user || ! password_verify($password, (string) $user['password'])) {
            return $this->error('Invalid email or password.', 401);
        }

        if ((int) $user['is_active'] !== 1) {
            return $this->error('Your account is deactivated. Please contact an administrator.', 403);
        }

        $now    = time();
        $ttl    = (int) env('jwt.ttl', 86400);
        $secret = (string) env('jwt.secret', 'change_this_to_a_long_random_secret_key_for_lms_2026');

        $tokenPayload = [
            'iss'   => base_url(),
            'iat'   => $now,
            'exp'   => $now + $ttl,
            'sub'   => (int) $user['id'],
            'role'  => $user['role'],
            'email' => $user['email'],
        ];

        $token = JWT::encode($tokenPayload, $secret, 'HS256');

        unset($user['password']);
        $user['id']        = (int) $user['id'];
        $user['is_active'] = (int) $user['is_active'];

        return $this->success([
            'token'      => $token,
            'expires_in' => $ttl,
            'user'       => $user,
        ], 'Login successful.');
    }

    public function me(): ResponseInterface
    {
        return $this->success(['user' => $this->currentUser()], 'Authenticated user fetched.');
    }

    public function logout(): ResponseInterface
    {
        return $this->success(null, 'Logged out successfully.');
    }
}
