---
name: BrokerX
tagline: A trading platform split into microservices, measured under load with k6.
summary: >-
  In the LOG430 course, a trading platform had to move to a distributed architecture, then prove
  it holds under load. On my own, I wrote five Spring Boot services, their gateway, the React front
  end and the observability stack, across eight repositories.
proofPoints:
  - title: 2.6 million k6 requests, none failed
    text: >-
      Three k6 runs of 27 to 31 minutes, up to 1,360 virtual users: about 490 requests per second
      sustained, a 0% failure rate and every check passed.
  - title: Identity passed on in signed headers
    text: >-
      The gateway checks the JWT once, then passes the user to the services in HMAC-signed
      headers; Auth, Market, Order and Wallet reject a request whose signature does not match.
    evidence: https://github.com/cedrikletarte/log430_gateway_service
  - title: An order runs a saga over 7 Kafka topics
    text: >-
      Order, Matching and Wallet hand the order over through 7 Kafka topics; a failed match or
      settlement triggers a compensation, and Matching publishes through an outbox table.
    evidence: https://github.com/cedrikletarte/log430_order_service/blob/HEAD/src/main/java/com/brokerx/order_service/application/service/OrderCompensationService.java
  - title: An order sent twice is placed once
    text: >-
      Every order carries an idempotency key kept in Redis; an integration test against a real
      Redis checks that a key already received is flagged as a duplicate.
    evidence: https://github.com/cedrikletarte/log430_order_service/blob/HEAD/src/test/java/com/brokerx/order_service/integration/RedisIdempotencyIntegrationTest.java
  - title: The four golden signals in Grafana
    text: >-
      Prometheus scrapes every service; two provisioned Grafana dashboards track latency,
      traffic, errors and saturation, and the k6 results.
---

## The problem

BrokerX is a mock trading platform: you sign up, fund a wallet, read the market and place buy or
sell orders. The course asked to move it to a distributed architecture, then to show with
measurements, not promises, that it holds under load.

## What I did

I split the platform into six Spring Boot applications, each in its own repository: five services
(authentication, market, orders, wallet, matching) and a Spring Cloud Gateway behind Traefik. The
gateway is the only way in: it checks the JWT, then passes the user's identity to the services in
signed headers, which every service behind the gateway verifies before answering.

An order crosses several services with no shared transaction, so it runs a saga over Kafka: Order
publishes the accepted order, Matching matches it, Wallet settles the payment, and a failure at any
step compensates the earlier ones. Redis keeps the idempotency keys, so an order sent twice is
placed only once.

To measure it, I set up Prometheus and Grafana, with a four-golden-signals dashboard, and a k6
script that chains a smoke test, a load ramp, a capacity test up to 1,000 arrivals per second and a
throughput test at 800 requests per second.

## The outcome

Over three runs of 27 to 31 minutes, the architecture served 2.6 million requests without a single
failure, at around 490 requests per second sustained, with a 95th-percentile latency between 1.0
and 1.6 seconds, above the one-second target the script set. These measurements date from late
October 2025, before the matching service was added.
