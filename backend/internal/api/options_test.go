package api

import (
	"context"
	"testing"

	"github.com/aws/aws-lambda-go/events"
)

// Preflight requests have no Authorization header; they must succeed so the
// browser sends the real request. Needs no database: it returns before any use of App.
func TestOptionsPreflightIsNotAuthenticated(t *testing.T) {
	for _, path := range []string{"/auth/login", "/app/state", "/me"} {
		var ev events.APIGatewayV2HTTPRequest
		ev.RawPath = path
		ev.RequestContext.HTTP.Method = "OPTIONS"
		resp := (&Handler{}).handleHTTP(context.Background(), ev)
		if resp.StatusCode != 204 {
			t.Errorf("OPTIONS %s = %d, want 204", path, resp.StatusCode)
		}
	}
}
