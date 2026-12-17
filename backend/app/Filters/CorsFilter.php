<?php

namespace App\Filters;

use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;

class CorsFilter implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        $response = service('response');
        $this->applyHeaders($request, $response);

        if (strtoupper($request->getMethod()) === 'OPTIONS') {
            return $response->setStatusCode(204);
        }

        return null;
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        $this->applyHeaders($request, $response);
        return $response;
    }

    private function applyHeaders(RequestInterface $request, ResponseInterface $response): void
    {
        $configured = (string) env('cors.allowedOrigin', 'http://localhost:5173');
        $allowed    = array_filter(array_map('trim', explode(',', $configured)));
        $origin     = $request->getHeaderLine('Origin');

        if ($origin !== '' && (in_array('*', $allowed, true) || in_array($origin, $allowed, true))) {
            $allowOrigin = $origin;
        } else {
            $allowOrigin = $allowed[0] ?? 'http://localhost:5173';
        }

        $response->setHeader('Access-Control-Allow-Origin', $allowOrigin);
        $response->setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Accept, X-Requested-With');
        $response->setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
        $response->setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
        $response->setHeader('Access-Control-Max-Age', '7200');
        $response->setHeader('Vary', 'Origin');
    }
}
