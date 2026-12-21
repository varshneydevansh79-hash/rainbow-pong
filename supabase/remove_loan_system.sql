-- Run once in Supabase SQL Editor to remove all loan-system database objects.
-- This removes simulated loan records, simulated balances, simulated inventory,
-- and their RPC functions. It does not modify real wallets or real inventory.

drop function if exists public.rp_sim_repay(uuid, integer);
drop function if exists public.rp_sim_purchase_item(uuid, integer, integer);
drop function if exists public.rp_sim_borrow(integer);
drop function if exists public.rp_sim_wallet_state();
drop function if exists public.rp_repay_loan_simulation(uuid, integer);
drop function if exists public.rp_create_loan_simulation(integer);
drop function if exists public.rp_accrue_loan_simulations();

drop table if exists public.rp_sim_inventory;
drop table if exists public.rp_sim_wallets;
drop table if exists public.rp_loan_simulation_payments;
drop table if exists public.rp_loan_simulations;
