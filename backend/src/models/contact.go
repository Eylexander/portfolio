package models

import (
	"time"

	"go.mongodb.org/mongo-driver/bson/primitive"
)

type ContactMessage struct {
	ID        primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	Name      string             `bson:"name" json:"name"`
	Email     string             `bson:"email" json:"email"`
	Subject   string             `bson:"subject" json:"subject"`
	Message   string             `bson:"message" json:"message"`
	CreatedAt time.Time          `bson:"created_at" json:"created_at"`
	IPAddress string             `bson:"ip_address" json:"-"`        // Internal use for rate limiting
	Honeypot  string             `bson:"-" json:"website"`           // Honeypot field for spam protection
	Captcha   string             `bson:"-" json:"captcha,omitempty"` // ALTCHA solution, only present on submission
	Notified  bool               `bson:"notified" json:"-"`          // Whether this message was included in a digest email
}
