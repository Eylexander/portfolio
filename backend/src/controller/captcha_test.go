package controller

import (
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"testing"
	"time"

	"eylexander/portfolio/backend/src/datastore"
	"eylexander/portfolio/backend/src/models"

	altcha "github.com/altcha-org/altcha-lib-go/v2"
)

// fakeStore records saved contact messages; any other call panics.
type fakeStore struct {
	datastore.DataStore
	saved []*models.ContactMessage
}

func (f *fakeStore) GetLastContactMessageTime(context.Context, string) (time.Time, error) {
	return time.Time{}, nil
}

func (f *fakeStore) CreateContactMessage(_ context.Context, msg *models.ContactMessage) error {
	f.saved = append(f.saved, msg)
	return nil
}

// newTestCaptcha uses a tiny workload so challenges are solved instantly.
func newTestCaptcha() *captcha {
	c := newCaptcha()
	c.cost, c.minCounter, c.maxCounter = 1, 5, 10
	return c
}

func solve(t *testing.T, challenge altcha.Challenge) string {
	t.Helper()
	solution, err := altcha.SolveChallenge(altcha.SolveChallengeOptions{
		Challenge: challenge,
		DeriveKey: altcha.DeriveKeyPBKDF2(),
	})
	if err != nil || solution == nil {
		t.Fatalf("solving challenge: solution=%v err=%v", solution, err)
	}
	return encode(t, altcha.Payload{Challenge: challenge, Solution: *solution})
}

func encode(t *testing.T, payload altcha.Payload) string {
	t.Helper()
	raw, err := json.Marshal(payload)
	if err != nil {
		t.Fatal(err)
	}
	return base64.StdEncoding.EncodeToString(raw)
}

func mustChallenge(t *testing.T, c *captcha) altcha.Challenge {
	t.Helper()
	challenge, err := c.newChallenge()
	if err != nil {
		t.Fatal(err)
	}
	return challenge
}

func TestCaptchaAcceptsSolutionOnlyOnce(t *testing.T) {
	c := newTestCaptcha()
	payload := solve(t, mustChallenge(t, c))

	if err := c.verify(payload); err != nil {
		t.Fatalf("first use: %v", err)
	}
	if err := c.verify(payload); !errors.Is(err, ErrCaptchaFailed) {
		t.Fatalf("replay: got %v, want ErrCaptchaFailed", err)
	}
}

func TestCaptchaRejectsInvalidPayloads(t *testing.T) {
	c := newTestCaptcha()

	unsolved := encode(t, altcha.Payload{Challenge: mustChallenge(t, c)})

	extended := mustChallenge(t, c)
	extended.Parameters.ExpiresAt += 3600

	expiring := newTestCaptcha()
	expiring.ttl = -time.Minute

	cases := map[string]struct {
		captcha *captcha
		payload string
	}{
		"missing":             {c, ""},
		"not base64":          {c, "%%%"},
		"not json":            {c, base64.StdEncoding.EncodeToString([]byte("nope"))},
		"unsolved":            {c, unsolved},
		"tampered expiry":     {c, solve(t, extended)},
		"from another server": {c, solve(t, mustChallenge(t, newTestCaptcha()))},
		"expired":             {expiring, solve(t, mustChallenge(t, expiring))},
	}
	for name, tc := range cases {
		t.Run(name, func(t *testing.T) {
			if err := tc.captcha.verify(tc.payload); !errors.Is(err, ErrCaptchaFailed) {
				t.Fatalf("got %v, want ErrCaptchaFailed", err)
			}
		})
	}
}

func TestCaptchaForgetsUsedChallengesAfterExpiry(t *testing.T) {
	c := newTestCaptcha()
	c.used["old"] = time.Now().Add(-time.Second)

	if err := c.verify(solve(t, mustChallenge(t, c))); err != nil {
		t.Fatal(err)
	}
	if _, ok := c.used["old"]; ok {
		t.Fatal("expired entry was not purged")
	}
}

func TestSubmitContactMessageRequiresCaptcha(t *testing.T) {
	t.Setenv("GOTIFY_URL", "")
	t.Setenv("GOTIFY_TOKEN", "")
	ds := &fakeStore{}
	ctrl := &Controller{ds: ds, captcha: newTestCaptcha()}
	ctx := context.Background()

	err := ctrl.SubmitContactMessage(ctx, &models.ContactMessage{Name: "bot"})
	if !errors.Is(err, ErrCaptchaFailed) || len(ds.saved) != 0 {
		t.Fatalf("without captcha: err=%v saved=%d", err, len(ds.saved))
	}

	payload := solve(t, mustChallenge(t, ctrl.captcha))
	if err := ctrl.SubmitContactMessage(ctx, &models.ContactMessage{Name: "human", Captcha: payload}); err != nil {
		t.Fatal(err)
	}
	if len(ds.saved) != 1 {
		t.Fatalf("saved %d messages, want 1", len(ds.saved))
	}
}

func TestSubmitContactMessageHoneypotStaysSilent(t *testing.T) {
	ds := &fakeStore{}
	ctrl := &Controller{ds: ds, captcha: newTestCaptcha()}

	if err := ctrl.SubmitContactMessage(context.Background(), &models.ContactMessage{Honeypot: "x"}); err != nil {
		t.Fatalf("honeypot should be ignored silently, got %v", err)
	}
	if len(ds.saved) != 0 {
		t.Fatal("honeypot message was saved")
	}
}
