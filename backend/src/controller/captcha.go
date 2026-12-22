package controller

import (
	crand "crypto/rand"
	"encoding/base64"
	"encoding/json"
	"errors"
	"math/rand/v2"
	"sync"
	"time"

	altcha "github.com/altcha-org/altcha-lib-go/v2"
)

// ErrCaptchaFailed is returned when a captcha solution is missing, invalid,
// expired or already used.
var ErrCaptchaFailed = errors.New("captcha verification failed")

// captcha issues and verifies ALTCHA proof-of-work challenges.
//
// Secrets and used challenges live in memory: a restart only makes visitors
// redo the check, but running several backend instances would need shared state.
type captcha struct {
	signatureSecret string
	keySecret       string
	ttl             time.Duration

	// Work for the visitor's browser: about minCounter to maxCounter key
	// derivations of cost iterations each. Raise these to slow bots down more.
	cost       int
	minCounter int
	maxCounter int

	mu   sync.Mutex
	used map[string]time.Time // challenge signature -> when it can be forgotten
}

func newCaptcha() *captcha {
	return &captcha{
		signatureSecret: crand.Text(),
		keySecret:       crand.Text(),
		ttl:             10 * time.Minute,
		cost:            5000,
		minCounter:      1000,
		maxCounter:      2000,
		used:            make(map[string]time.Time),
	}
}

func (c *captcha) newChallenge() (altcha.Challenge, error) {
	counter := c.minCounter + rand.IntN(c.maxCounter-c.minCounter)
	expiresAt := time.Now().Add(c.ttl)
	return altcha.CreateChallenge(altcha.CreateChallengeOptions{
		Algorithm:              "PBKDF2/SHA-256",
		DeriveKey:              altcha.DeriveKeyPBKDF2(),
		Cost:                   c.cost,
		Counter:                &counter,
		ExpiresAt:              &expiresAt,
		HMACSignatureSecret:    c.signatureSecret,
		HMACKeySignatureSecret: c.keySecret,
	})
}

// verify checks the base64 payload produced by the widget and marks its
// challenge as used, so each solution is accepted only once.
func (c *captcha) verify(encoded string) error {
	raw, err := base64.StdEncoding.DecodeString(encoded)
	if err != nil {
		return ErrCaptchaFailed
	}
	var payload altcha.Payload
	if err := json.Unmarshal(raw, &payload); err != nil {
		return ErrCaptchaFailed
	}

	result, err := altcha.VerifySolution(altcha.VerifySolutionOptions{
		Challenge:              payload.Challenge,
		Solution:               payload.Solution,
		DeriveKey:              altcha.DeriveKeyPBKDF2(),
		HMACSignatureSecret:    c.signatureSecret,
		HMACKeySignatureSecret: c.keySecret,
	})
	if err != nil || !result.Verified {
		return ErrCaptchaFailed
	}

	c.mu.Lock()
	defer c.mu.Unlock()

	now := time.Now()
	for signature, forgetAt := range c.used {
		if now.After(forgetAt) {
			delete(c.used, signature)
		}
	}
	if _, replayed := c.used[payload.Challenge.Signature]; replayed {
		return ErrCaptchaFailed
	}
	// Keep it a little past expiry so it can't be replayed right at the deadline.
	c.used[payload.Challenge.Signature] = time.Unix(payload.Challenge.Parameters.ExpiresAt, 0).Add(time.Minute)
	return nil
}

// NewCaptchaChallenge returns a new challenge for the contact form.
func (c *Controller) NewCaptchaChallenge() (altcha.Challenge, error) {
	return c.captcha.newChallenge()
}
