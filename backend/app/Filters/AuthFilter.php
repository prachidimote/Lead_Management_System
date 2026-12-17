<?php

namespace App\Filters;

use App\Libraries\AuthContext;
use App\Models\UserModel;
use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Throwable;

class AuthFilter implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        $authHeader = $request->getHeaderLine('Authorization');
        if ($authHeader === '') {
            $authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
        }

        if (! preg_match('/^Bearer\s+(.+)$/i', trim($authHeader), $matches)) {
            return $this->unauthorized('Authentication token is required.');
        }

        $token  = trim($matches[1]);
        $secret = (string) env('jwt.secret', 'change_this_to_a_long_random_secret_key_for_lms_2026');

        try {
            $decoded = JWT::decode($token, new Key($secret, 'HS256'));
        } catch (Throwable $e) {
            return $this->unauthorized('Invalid or expired authentication token.');
        }

        $userId = (int) ($decoded->sub ?? 0);
        if ($userId <= 0) {
            return $this->unauthorized('Invalid token payload.');
        }

        $userModel = new UserModel();
        $user      = $userModel->find($userId);

        if (! $user) {
            return $this->unauthorized('User account no longer exists.');
        }

        if ((int) $user['is_active'] !== 1) {
            return service('response')->setStatusCode(403)->setJSON([
                'status'  => 'error',
                'message' => 'Your account has been deactivated. Contact an administrator.',
            ]);
        }

        unset($user['password']);
        $user['id']        = (int) $user['id'];
        $user['is_active'] = (int) $user['is_active'];
        AuthContext::setUser($user);

        return null;
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        return null;
    }

    private function unauthorized(string $message): ResponseInterface
    {
        return service('response')->setStatusCode(401)->setJSON([
            'status'  => 'error',
            'message' => $message,
        ]);
    }
}
